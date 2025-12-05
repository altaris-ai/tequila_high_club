import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { usePlatform, isRouteAllowedOnWeb } from '@/lib/platform';
import { DownloadAppModal } from './download-app-modal';

interface RouteGuardProps {
  children: React.ReactNode;
}

export function RouteGuard({ children }: RouteGuardProps) {
  const { isWeb } = usePlatform();
  const [location, setLocation] = useLocation();
  const [showModal, setShowModal] = useState(false);
  const [blockedFeature, setBlockedFeature] = useState<string>('');

  useEffect(() => {
    if (isWeb && !isRouteAllowedOnWeb(location)) {
      const featureMap: Record<string, string> = {
        '/scan': 'Bottle Scanner',
        '/community': 'Community',
        '/profile': 'Profile',
        '/collection': 'My Collection',
        '/wishlist': 'Wishlist',
        '/my-masterclasses': 'My Masterclasses',
        '/subscription': 'Subscription',
        '/settings': 'Settings',
        '/nom-lookup': 'NOM Lookup',
        '/send-shot': 'Send a Shot',
        '/messages': 'Messages',
        '/achievements': 'Achievements',
      };
      
      const feature = Object.entries(featureMap).find(([path]) => 
        location.startsWith(path)
      )?.[1] || 'this feature';
      
      setBlockedFeature(feature);
      setShowModal(true);
    }
  }, [location, isWeb]);

  const handleCloseModal = () => {
    setShowModal(false);
    setLocation('/');
  };

  return (
    <>
      {children}
      <DownloadAppModal 
        open={showModal} 
        onClose={handleCloseModal}
        feature={blockedFeature}
      />
    </>
  );
}
