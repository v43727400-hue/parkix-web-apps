import { useCallback, useEffect, useRef, useState } from 'react';

function cameraErrorMessage(error) {
  switch (error?.name) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
    case 'SecurityError':
      return 'Camera access was blocked. Allow camera permission in your browser, then try again.';
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return 'No camera was found. Connect a webcam or USB camera, then try again.';
    case 'NotReadableError':
    case 'TrackStartError':
      return 'The camera is busy or unavailable. Close other apps using it and retry.';
    case 'OverconstrainedError':
      return 'The selected camera does not support the requested video settings.';
    default:
      return error?.message || 'The camera could not be started.';
  }
}

/**
 * Browser camera access for webcams and USB cameras.
 * Requests permission only when `start()` is called from a user gesture.
 * All frames stay in the browser; nothing is uploaded.
 */
export default function useCamera() {
  const supported =
    typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const mountedRef = useRef(true);

  const [status, setStatus] = useState(supported ? 'idle' : 'unsupported');
  const [devices, setDevices] = useState([]);
  const [activeDeviceId, setActiveDeviceId] = useState('');
  const [deviceLabel, setDeviceLabel] = useState('');
  const [resolution, setResolution] = useState('');
  const [error, setError] = useState('');

  const stopTracks = useCallback(() => {
    const stream = streamRef.current;
    streamRef.current = null;
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
    }
    const video = videoRef.current;
    if (video) {
      try {
        video.pause();
      } catch {
        // Some browsers throw when pause is called before metadata is ready.
      }
      video.srcObject = null;
    }
  }, []);

  const enumerateDevices = useCallback(async () => {
    if (!supported) return [];
    try {
      const all = await navigator.mediaDevices.enumerateDevices();
      const cameras = all
        .filter((device) => device.kind === 'videoinput')
        .map((device, index) => ({
          deviceId: device.deviceId,
          label: device.label || `Camera ${index + 1}`,
        }));
      if (mountedRef.current) setDevices(cameras);
      return cameras;
    } catch {
      return [];
    }
  }, [supported]);

  useEffect(() => {
    mountedRef.current = true;
    enumerateDevices();
    const mediaDevices = navigator.mediaDevices;
    const handleDeviceChange = () => enumerateDevices();
    mediaDevices?.addEventListener?.('devicechange', handleDeviceChange);
    return () => {
      mountedRef.current = false;
      mediaDevices?.removeEventListener?.('devicechange', handleDeviceChange);
      stopTracks();
    };
  }, [enumerateDevices, stopTracks]);

  // Attach the stream only after the <video> element is mounted.
  useEffect(() => {
    if (status !== 'active') return;
    const video = videoRef.current;
    const stream = streamRef.current;
    if (!video || !stream) return;
    if (video.srcObject !== stream) video.srcObject = stream;
    video.play().catch(() => {
      // Autoplay is muted, so this should not happen in modern browsers.
    });
  }, [status]);

  const start = useCallback(
    async (requestedDeviceId) => {
      if (!supported) {
        setStatus('unsupported');
        setError('Camera access requires localhost or HTTPS and a browser with MediaDevices support.');
        return false;
      }

      setStatus('requesting');
      setError('');
      stopTracks();

      try {
        const videoConstraints = {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30, max: 30 },
          ...(requestedDeviceId ? { deviceId: { exact: requestedDeviceId } } : {}),
        };
        const stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: false,
        });

        if (!mountedRef.current) {
          stream.getTracks().forEach((track) => track.stop());
          return false;
        }

        streamRef.current = stream;
        const track = stream.getVideoTracks()[0];
        const settings = track?.getSettings?.() || {};
        setActiveDeviceId(settings.deviceId || requestedDeviceId || '');
        setDeviceLabel(track?.label || 'Device camera');
        setResolution(
          settings.width && settings.height
            ? `${settings.width} x ${settings.height}`
            : 'Video stream',
        );
        setStatus('active');
        await enumerateDevices();
        return true;
      } catch (cameraError) {
        stopTracks();
        if (mountedRef.current) {
          setStatus('error');
          setError(cameraErrorMessage(cameraError));
        }
        return false;
      }
    },
    [enumerateDevices, stopTracks, supported],
  );

  const stop = useCallback(() => {
    stopTracks();
    setStatus(supported ? 'idle' : 'unsupported');
    setError('');
    setResolution('');
    setDeviceLabel('');
  }, [stopTracks, supported]);

  const capture = useCallback((maxWidth = 1280) => {
    const video = videoRef.current;
    if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
      return null;
    }
    const scale = Math.min(1, maxWidth / video.videoWidth);
    const width = Math.round(video.videoWidth * scale);
    const height = Math.round(video.videoHeight * scale);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) return null;
    context.drawImage(video, 0, 0, width, height);
    return canvas.toDataURL('image/jpeg', 0.9);
  }, []);

  return {
    supported,
    videoRef,
    status,
    isActive: status === 'active',
    isRequesting: status === 'requesting',
    devices,
    activeDeviceId,
    deviceLabel,
    resolution,
    error,
    start,
    stop,
    switchDevice: start,
    refreshDevices: enumerateDevices,
    capture,
  };
}
