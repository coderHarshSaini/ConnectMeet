import { useState, useEffect, useRef, useCallback } from 'react';
import { useSocket } from '../context/SocketContext';
import { rtcConfiguration, mediaConstraints } from '../services/webrtcConfig';

export const useWebRTC = ({ roomId, user }) => {
  const { socket, isConnected } = useSocket();

  const [localStream, setLocalStream] = useState(null);
  const [mediaReady, setMediaReady] = useState(false);
  const [peers, setPeers] = useState([]); // Array of { socketId, id, name, user, stream, streamVersion, isMuted, isVideoOff }
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [permissionError, setPermissionError] = useState(null);

  // Screen Sharing State
  const [screenStream, setScreenStream] = useState(null);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [screenPresenter, setScreenPresenter] = useState(null); // { socketId, name, isLocal }

  // Persistent References (prevent stale closures & unwanted effect teardowns)
  const peerConnections = useRef(new Map()); // socketId -> RTCPeerConnection
  const iceCandidateQueues = useRef(new Map()); // socketId -> candidate[]
  const remoteStreamsRef = useRef(new Map()); // socketId -> MediaStream (fallback when event.streams is empty)
  const localStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const userRef = useRef(user);
  const isScreenSharingRef = useRef(false);
  const isMutedRef = useRef(false);
  const isVideoOffRef = useRef(false);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    isScreenSharingRef.current = isScreenSharing;
  }, [isScreenSharing]);

  // 1. Initialize local camera & microphone media stream before joining signaling room
  useEffect(() => {
    let active = true;

    async function initMedia() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (active) {
          setPermissionError(
            'Camera/microphone requires HTTPS or localhost. Joining in view-only mode.'
          );
          isMutedRef.current = true;
          isVideoOffRef.current = true;
          setIsMuted(true);
          setIsVideoOff(true);
          setMediaReady(true);
        }
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia(mediaConstraints);
        if (!active) {
          // Stop tracks immediately if component unmounted (e.g. React StrictMode double-invoke)
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        localStreamRef.current = stream;
        setLocalStream(stream);
        setPermissionError(null);
        isMutedRef.current = false;
        isVideoOffRef.current = false;
        setIsMuted(false);
        setIsVideoOff(false);
      } catch (err) {
        console.warn('Video+Audio capture failed, trying audio-only fallback:', err.name, err.message);

        // Fallback: try audio-only (handles Windows exclusive camera lock when testing two tabs/browsers)
        try {
          const audioOnlyStream = await navigator.mediaDevices.getUserMedia({
            audio: mediaConstraints.audio,
            video: false,
          });
          if (!active) {
            audioOnlyStream.getTracks().forEach((track) => track.stop());
            return;
          }
          localStreamRef.current = audioOnlyStream;
          setLocalStream(audioOnlyStream);
          isMutedRef.current = false;
          isVideoOffRef.current = true;
          setIsMuted(false);
          setIsVideoOff(true);
          setPermissionError(
            'Camera is unavailable or in use by another app. Joined with microphone only.'
          );
        } catch (audioErr) {
          console.warn('Media capture warning (audio fallback failed):', audioErr.name, audioErr.message);
          if (active) {
            setPermissionError(
              audioErr.name === 'NotAllowedError'
                ? 'Microphone and camera permissions were denied. Joining in view-only mode.'
                : 'Could not access camera or microphone. Joining in view-only mode.'
            );
            isMutedRef.current = true;
            isVideoOffRef.current = true;
            setIsMuted(true);
            setIsVideoOff(true);
          }
        }
      } finally {
        if (active) {
          setMediaReady(true);
        }
      }
    }

    initMedia();

    return () => {
      active = false;
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => track.stop());
        localStreamRef.current = null;
      }
      if (screenStreamRef.current) {
        screenStreamRef.current.getTracks().forEach((track) => track.stop());
        screenStreamRef.current = null;
      }
    };
  }, []);

  // Helper to remove peer cleanly
  const removePeer = useCallback((peerSocketId) => {
    const pc = peerConnections.current.get(peerSocketId);
    if (pc) {
      pc.close();
      peerConnections.current.delete(peerSocketId);
    }
    iceCandidateQueues.current.delete(peerSocketId);
    remoteStreamsRef.current.delete(peerSocketId);
    setPeers((prev) => prev.filter((p) => p.socketId !== peerSocketId));

    // Clear presenter if leaving peer was presenting
    setScreenPresenter((prev) => (prev?.socketId === peerSocketId ? null : prev));
  }, []);

  // Helper to create and configure a peer connection
  const createPeerConnection = useCallback((peerSocketId, peerUser, isInitiator = false) => {
    if (peerConnections.current.has(peerSocketId)) {
      return peerConnections.current.get(peerSocketId);
    }

    const pc = new RTCPeerConnection(rtcConfiguration);
    peerConnections.current.set(peerSocketId, pc);
    if (!iceCandidateQueues.current.has(peerSocketId)) {
      iceCandidateQueues.current.set(peerSocketId, []);
    }

    // Add active tracks (screen share video track if sharing, else camera track)
    const activeAudioTrack = localStreamRef.current?.getAudioTracks()[0];
    const activeVideoTrack =
      isScreenSharingRef.current && screenStreamRef.current
        ? screenStreamRef.current.getVideoTracks()[0]
        : localStreamRef.current?.getVideoTracks()[0];
    const videoStream =
      isScreenSharingRef.current && screenStreamRef.current
        ? screenStreamRef.current
        : localStreamRef.current;

    if (activeAudioTrack && localStreamRef.current) {
      pc.addTrack(activeAudioTrack, localStreamRef.current);
    } else if (isInitiator) {
      // Ensure SDP offer still negotiates audio reception even when local mic is unavailable
      pc.addTransceiver('audio', { direction: 'recvonly' });
    }

    if (activeVideoTrack && videoStream) {
      pc.addTrack(activeVideoTrack, videoStream);
    } else if (isInitiator) {
      // Ensure SDP offer still negotiates video reception even when local camera is unavailable
      pc.addTransceiver('video', { direction: 'recvonly' });
    }

    // ICE Candidate generation
    pc.onicecandidate = (event) => {
      if (event.candidate && socket) {
        socket.emit('ice-candidate', {
          target: peerSocketId,
          candidate: event.candidate,
        });
      }
    };

    // Remote media tracks arriving
    pc.ontrack = (event) => {
      let remoteStream = event.streams && event.streams[0];
      if (!remoteStream) {
        if (!remoteStreamsRef.current.has(peerSocketId)) {
          remoteStreamsRef.current.set(peerSocketId, new MediaStream());
        }
        remoteStream = remoteStreamsRef.current.get(peerSocketId);
        if (!remoteStream.getTracks().some((t) => t.id === event.track.id)) {
          remoteStream.addTrack(event.track);
        }
      }

      console.log(`🎥 [WebRTC] Received remote ${event.track.kind} track from ${peerSocketId}`);

      setPeers((prevPeers) => {
        const index = prevPeers.findIndex((p) => p.socketId === peerSocketId);
        if (index > -1) {
          const updated = [...prevPeers];
          updated[index] = {
            ...updated[index],
            stream: remoteStream,
            streamVersion: (updated[index].streamVersion || 0) + 1,
          };
          return updated;
        }
        return [
          ...prevPeers,
          {
            socketId: peerSocketId,
            id: peerUser?._id || peerSocketId,
            name: peerUser?.name || 'Participant',
            user: peerUser,
            stream: remoteStream,
            streamVersion: 1,
            isMuted: false,
            isVideoOff: false,
          },
        ];
      });
    };

    pc.oniceconnectionstatechange = () => {
      console.log(`🌐 [WebRTC] ICE state (${peerSocketId}): ${pc.iceConnectionState}`);
    };

    // Only clean up peer on permanent failure/close (not transient 'disconnected')
    pc.onconnectionstatechange = () => {
      console.log(`🔗 [WebRTC] Connection state (${peerSocketId}): ${pc.connectionState}`);
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
        removePeer(peerSocketId);
      }
    };

    return pc;
  }, [socket, removePeer]);

  // 2. Stop Screen Share
  const stopScreenShare = useCallback(() => {
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((track) => track.stop());
      screenStreamRef.current = null;
    }
    isScreenSharingRef.current = false;
    setScreenStream(null);
    setIsScreenSharing(false);
    setScreenPresenter(null);

    // Hot-swap back to local camera track on all peers
    const cameraTrack = localStreamRef.current?.getVideoTracks()[0] || null;
    peerConnections.current.forEach((pc) => {
      const videoTransceiver = pc
        .getTransceivers()
        .find((t) => t.receiver?.track?.kind === 'video' || t.sender?.track?.kind === 'video');
      if (videoTransceiver?.sender) {
        videoTransceiver.sender
          .replaceTrack(cameraTrack)
          .catch((e) => console.warn('replaceTrack to camera error:', e));
      }
    });

    if (socket && roomId) {
      socket.emit('screen-share-stopped', { roomId });
    }
  }, [socket, roomId]);

  // 3. Start Screen Share
  const startScreenShare = useCallback(async () => {
    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: { cursor: 'always' },
        audio: false,
      });

      const screenTrack = displayStream.getVideoTracks()[0];
      screenStreamRef.current = displayStream;
      isScreenSharingRef.current = true;
      setScreenStream(displayStream);
      setIsScreenSharing(true);
      setScreenPresenter({
        socketId: socket?.id || 'local',
        name: userRef.current?.name || 'You',
        isLocal: true,
      });

      // Hot-swap webcam video track with screen track across all active peer connections
      peerConnections.current.forEach((pc) => {
        const videoTransceiver = pc
          .getTransceivers()
          .find((t) => t.receiver?.track?.kind === 'video' || t.sender?.track?.kind === 'video');
        if (videoTransceiver?.sender) {
          videoTransceiver.sender
            .replaceTrack(screenTrack)
            .catch((e) => console.warn('replaceTrack to screen error:', e));
        }
      });

      // Handle browser's native "Stop Sharing" floating bar
      screenTrack.onended = () => {
        stopScreenShare();
      };

      if (socket && roomId) {
        socket.emit('screen-share-started', {
          roomId,
          presenterName: userRef.current?.name || 'Participant',
        });
      }
    } catch (err) {
      console.warn('Screen share canceled or denied by user:', err);
    }
  }, [socket, roomId, stopScreenShare]);

  // Toggle Screen Share
  const toggleScreenShare = useCallback(() => {
    if (isScreenSharing) {
      stopScreenShare();
    } else {
      startScreenShare();
    }
  }, [isScreenSharing, startScreenShare, stopScreenShare]);

  // 4. Socket.io signaling event listeners (runs ONLY after local media init completes)
  useEffect(() => {
    if (!socket || !isConnected || !roomId || !mediaReady) return;

    const currentUser = userRef.current;

    // Register listeners BEFORE emitting join-meeting so we never miss early events
    const handleAllUsers = async (existingUsers) => {
      for (const peerInfo of existingUsers) {
        const pc = createPeerConnection(peerInfo.socketId, peerInfo.user, true);

        setPeers((prev) => {
          if (!prev.some((p) => p.socketId === peerInfo.socketId)) {
            return [
              ...prev,
              {
                socketId: peerInfo.socketId,
                id: peerInfo.user?._id || peerInfo.socketId,
                name: peerInfo.user?.name || 'Participant',
                user: peerInfo.user,
                stream: null,
                streamVersion: 0,
                isMuted: peerInfo.isMuted || false,
                isVideoOff: peerInfo.isVideoOff || false,
              },
            ];
          }
          return prev;
        });

        try {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          socket.emit('offer', {
            target: peerInfo.socketId,
            sdp: pc.localDescription,
            callerUser: userRef.current,
          });
        } catch (err) {
          console.error('Error creating SDP offer:', err);
        }
      }
    };

    const handleUserJoined = ({ socketId, user: newUser, isMuted: peerMuted, isVideoOff: peerVideoOff }) => {
      setPeers((prev) => {
        if (!prev.some((p) => p.socketId === socketId)) {
          return [
            ...prev,
            {
              socketId,
              id: newUser?._id || socketId,
              name: newUser?.name || 'Participant',
              user: newUser,
              stream: null,
              streamVersion: 0,
              isMuted: peerMuted || false,
              isVideoOff: peerVideoOff || false,
            },
          ];
        }
        return prev;
      });
    };

    const handleOffer = async ({ callerId, callerUser, sdp }) => {
      const pc = createPeerConnection(callerId, callerUser, false);

      // Ensure peer metadata exists even if offer arrives before user-joined
      setPeers((prev) => {
        if (!prev.some((p) => p.socketId === callerId)) {
          return [
            ...prev,
            {
              socketId: callerId,
              id: callerUser?._id || callerId,
              name: callerUser?.name || 'Participant',
              user: callerUser,
              stream: null,
              streamVersion: 0,
              isMuted: false,
              isVideoOff: false,
            },
          ];
        }
        return prev;
      });

      try {
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));

        const queue = iceCandidateQueues.current.get(callerId) || [];
        while (queue.length > 0) {
          const cand = queue.shift();
          try {
            await pc.addIceCandidate(new RTCIceCandidate(cand));
          } catch (candErr) {
            console.warn('Queued ICE candidate warning:', candErr.message);
          }
        }

        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);

        socket.emit('answer', {
          target: callerId,
          sdp: pc.localDescription,
        });
      } catch (err) {
        console.error('Error handling SDP offer:', err);
      }
    };

    const handleAnswer = async ({ responderId, sdp }) => {
      const pc = peerConnections.current.get(responderId);
      if (pc) {
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(sdp));

          const queue = iceCandidateQueues.current.get(responderId) || [];
          while (queue.length > 0) {
            const cand = queue.shift();
            try {
              await pc.addIceCandidate(new RTCIceCandidate(cand));
            } catch (candErr) {
              console.warn('Queued ICE candidate warning:', candErr.message);
            }
          }
        } catch (err) {
          console.error('Error setting remote description for answer:', err);
        }
      }
    };

    const handleIceCandidate = async ({ senderId, candidate }) => {
      const pc = peerConnections.current.get(senderId);
      if (pc && pc.remoteDescription && pc.remoteDescription.type) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (err) {
          console.error('Error adding ICE candidate:', err);
        }
      } else {
        const queue = iceCandidateQueues.current.get(senderId) || [];
        queue.push(candidate);
        iceCandidateQueues.current.set(senderId, queue);
      }
    };

    const handlePeerAudioToggled = ({ socketId, isMuted: muted }) => {
      setPeers((prev) =>
        prev.map((p) => (p.socketId === socketId ? { ...p, isMuted: muted } : p))
      );
    };

    const handlePeerVideoToggled = ({ socketId, isVideoOff: off }) => {
      setPeers((prev) =>
        prev.map((p) => (p.socketId === socketId ? { ...p, isVideoOff: off } : p))
      );
    };

    const handleScreenShareStarted = ({ socketId, presenterName }) => {
      if (socketId !== socket.id) {
        setScreenPresenter({
          socketId,
          name: presenterName || 'Participant',
          isLocal: false,
        });
      }
    };

    const handleScreenShareStopped = ({ socketId }) => {
      setScreenPresenter((prev) => (prev?.socketId === socketId ? null : prev));
    };

    const handleUserLeft = ({ socketId }) => {
      removePeer(socketId);
    };

    socket.on('all-users', handleAllUsers);
    socket.on('user-joined', handleUserJoined);
    socket.on('offer', handleOffer);
    socket.on('answer', handleAnswer);
    socket.on('ice-candidate', handleIceCandidate);
    socket.on('peer-audio-toggled', handlePeerAudioToggled);
    socket.on('peer-video-toggled', handlePeerVideoToggled);
    socket.on('screen-share-started', handleScreenShareStarted);
    socket.on('screen-share-stopped', handleScreenShareStopped);
    socket.on('user-left', handleUserLeft);

    // Join the meeting room after listeners are active and local media is ready
    socket.emit('join-meeting', {
      roomId,
      user: currentUser,
      isMuted: isMutedRef.current,
      isVideoOff: isVideoOffRef.current,
    });

    return () => {
      socket.off('all-users', handleAllUsers);
      socket.off('user-joined', handleUserJoined);
      socket.off('offer', handleOffer);
      socket.off('answer', handleAnswer);
      socket.off('ice-candidate', handleIceCandidate);
      socket.off('peer-audio-toggled', handlePeerAudioToggled);
      socket.off('peer-video-toggled', handlePeerVideoToggled);
      socket.off('screen-share-started', handleScreenShareStarted);
      socket.off('screen-share-stopped', handleScreenShareStopped);
      socket.off('user-left', handleUserLeft);

      socket.emit('leave-meeting', { roomId });

      peerConnections.current.forEach((pc) => pc.close());
      peerConnections.current.clear();
      iceCandidateQueues.current.clear();
      remoteStreamsRef.current.clear();
      setPeers([]);
    };
  }, [socket, isConnected, roomId, mediaReady, createPeerConnection, removePeer]);

  // Toggle Microphone
  const toggleAudio = useCallback(() => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        const newMutedState = !audioTrack.enabled;
        isMutedRef.current = newMutedState;
        setIsMuted(newMutedState);

        if (socket && roomId) {
          socket.emit('toggle-audio', { roomId, isMuted: newMutedState });
        }
        return;
      }
    }
    setIsMuted((prev) => {
      const next = !prev;
      isMutedRef.current = next;
      return next;
    });
  }, [socket, roomId]);

  // Toggle Camera
  const toggleVideo = useCallback(() => {
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        const newVideoOffState = !videoTrack.enabled;
        isVideoOffRef.current = newVideoOffState;
        setIsVideoOff(newVideoOffState);

        if (socket && roomId) {
          socket.emit('toggle-video', { roomId, isVideoOff: newVideoOffState });
        }
        return;
      }
    }
    setIsVideoOff((prev) => {
      const next = !prev;
      isVideoOffRef.current = next;
      return next;
    });
  }, [socket, roomId]);

  // Clean Leave Action
  const leaveMeeting = useCallback(() => {
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((track) => track.stop());
      screenStreamRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
    peerConnections.current.forEach((pc) => pc.close());
    peerConnections.current.clear();
    iceCandidateQueues.current.clear();
    remoteStreamsRef.current.clear();

    if (socket && roomId) {
      socket.emit('leave-meeting', { roomId });
    }
    isScreenSharingRef.current = false;
    setPeers([]);
    setScreenStream(null);
    setIsScreenSharing(false);
    setScreenPresenter(null);
  }, [socket, roomId]);

  return {
    localStream,
    peers,
    peerConnections: peerConnections.current,
    isMuted,
    isVideoOff,
    permissionError,
    screenStream,
    isScreenSharing,
    screenPresenter,
    toggleAudio,
    toggleVideo,
    toggleScreenShare,
    startScreenShare,
    stopScreenShare,
    leaveMeeting,
  };
};

export default useWebRTC;
