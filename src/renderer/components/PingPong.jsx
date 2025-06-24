import React, { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { setPing, setPong, setState } from '../redux/slices/pingPongSlice';

const PingPong = () => {
  const message = useSelector((state) => state.pingPong.message);
  const dispatch = useDispatch();

  // Load persisted state on mount
  useEffect(() => {
    (async() => {
    const response = await window.electronAPI.ipc.send('getStoreValue', 'pingPong');
    if (response.success) {
      const receivedState = response.state;
      if (receivedState) {
        // Ensure it's a plain object
        const plainState = { ...receivedState };
        dispatch(setState(plainState));
      }
    } else {
      console.error('Failed to load PingPong state:', response.error);
    }
    })();
  }, [dispatch]);

  const handlePing = () => {
    dispatch(setPing());
  };

  const handlePong = () => {
    dispatch(setPong());
  };

  return (
    <div>
      <h2>Ping-Pong Example</h2>
      <p>Message: {message}</p>
      <button onClick={handlePing}>Ping</button>
      <button onClick={handlePong}>Pong</button>
    </div>
  );
};

export default PingPong;
