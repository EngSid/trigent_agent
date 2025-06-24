import React from 'react';
import OpnbookHero from '../../../assets/opnbook-icon.png';

const Login = () => {
  // Trigger the custom OAuth flow.
  const handleLogin = () => {
    window.electronAPI.startOAuth();
  };

  return (
    <div className="h-screen flex items-center justify-center bg-gray-100 relative drag">
      {/* Background Image */}
      <div
        className="absolute inset-0 bg-cover bg-center opacity-10"
        style={{ 
          backgroundImage: `url(${OpnbookHero})`,
          backgroundSize: "contain", // Ensure the whole logo is visible
          backgroundRepeat: "no-repeat",
        }}
      ></div>

      {/* Glassmorphic Login Box */}
      <div className="flex flex-col relative bg-white/80 backdrop-blur-md rounded-2xl shadow-lg p-10 w-96 text-center border border-gray-200 no-drag">
        <img
          src={OpnbookHero}
          alt="Opnbook Logo"
          className="w-20 mx-auto mb-4"
        />
        <h2 className="text-2xl font-semibold text-gray-900 mb-2">
          Welcome to Opnbook Insights
        </h2>
        <p className="text-gray-600 mb-6">
          Sign in to continue with the AI-powered assistant.
        </p>

        {/* Login Button */}
        <button
          onClick={handleLogin}
          className="w-full py-3 text-lg font-medium text-white bg-blue-600 hover:bg-blue-700 transition rounded-lg shadow-md cursor-pointer"
        >
          Sign In
        </button>
        {/* Skip Sign In Button */}
        <button
          onClick={() => {
            localStorage.setItem('clerkSessionToken', JSON.stringify({ id_token: 'dummy-token', user_id: 'dev-user' }));
            localStorage.setItem('clerkUserData', JSON.stringify({ user_id: 'dev-user', given_name: 'Dev', family_name: 'User', email: 'dev@local.test', createdAt: Date.now() }));
            window.location.reload();
          }}
          className="w-full py-2 mt-2 text-md font-medium text-blue-600 bg-white border border-blue-600 hover:bg-blue-50 transition rounded-lg shadow-sm cursor-pointer"
        >
          Skip Sign In (Dev Only)
        </button>
        <br/>
        <span className='text-xs'>
          You'll be redirected to your default browser to log in and then brought back here.
        </span>
      </div>
    </div>
  );
};

export default Login;
