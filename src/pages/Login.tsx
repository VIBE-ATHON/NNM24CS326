import { PlayfulLogin } from '@/components/PlayfulLogin';
import { useNavigate } from 'react-router-dom';

export default function LoginPage() {
  const navigate = useNavigate();

  const handleLogin = async (email: string, password: string) => {
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // For demo purposes, accept any email/password
    if (email && password) {
      // In a real app, you'd validate credentials here
      localStorage.setItem('user', JSON.stringify({ email, loggedIn: true }));
      navigate('/');
      return { success: true };
    }
    
    return { success: false, error: 'Invalid credentials! 🤔' };
  };

  const handleSignUp = () => {
    // Navigate to sign up page or show sign up modal
    console.log('Sign up clicked');
    alert('Sign up functionality would go here! 🎉');
  };

  return (
    <PlayfulLogin 
      onLogin={handleLogin}
      onSignUp={handleSignUp}
    />
  );
}