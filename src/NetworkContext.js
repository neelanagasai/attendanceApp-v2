import React, { createContext, useState, useEffect, useContext } from 'react';
import offlineService from './components/offlineService'; // Assuming path is correct based on your HEAD

const NetworkContext = createContext();

export const useNetworkStatus = () => useContext(NetworkContext);

export const NetworkProvider = ({ children }) => {
    const [isOnline, setIsOnline] = useState(navigator.onLine);

    useEffect(() => {
        // On initial load, check connectivity and sync if online
        if (navigator.onLine) {
            console.log('App loaded, already online. Triggering sync.');
            offlineService.processSyncQueue();
        }

        // 1. Browser native events for quick updates
        const handleOnline = () => {
            console.log('Browser event: online');
            setIsOnline(true);
            // When connection is restored, process the sync queue
            console.log('Connection restored. Triggering sync.');
            offlineService.processSyncQueue();
        };
        
        const handleOffline = () => {
            console.log('Browser event: offline');
            setIsOnline(false);
        };

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        // 2. Polling mechanism to verify general internet access more frequently
        const checkConnectivity = async () => {
            try {
                // Lightweight HEAD request to the app shell. If this works,
                // the browser has network access and the frontend is reachable.
                await fetch(`/index.html?_=${Date.now()}`, {
                    method: 'HEAD',
                    cache: 'no-store',
                });

                setIsOnline(currentStatus => {
                    if (!currentStatus) {
                        console.log('Polling check: now online');
                        console.log('Connection restored (via polling). Triggering sync.');
                        offlineService.processSyncQueue();
                    }
                    return true;
                });
            } catch (error) {
                setIsOnline(currentStatus => {
                    if (currentStatus) console.log('Polling check: now offline');
                    return false;
                });
            }
        };

        // Run an immediate connectivity check, then poll every 3 seconds.
        checkConnectivity();
        const intervalId = setInterval(checkConnectivity, 3000);

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
            clearInterval(intervalId);
        };
    }, []); // This effect runs only once on component mount.

    return (
        <NetworkContext.Provider value={{ isOnline }}>
            {children}
        </NetworkContext.Provider>
    );
};