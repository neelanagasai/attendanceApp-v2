import React, { createContext, useState, useEffect, useContext } from 'react';
<<<<<<< HEAD
import offlineService from './components/offlineService';
=======
>>>>>>> 3868989eaab8195f82dab55746bbd75330cd47ec

const NetworkContext = createContext();

export const useNetworkStatus = () => useContext(NetworkContext);

export const NetworkProvider = ({ children }) => {
    const [isOnline, setIsOnline] = useState(navigator.onLine);

    useEffect(() => {
<<<<<<< HEAD
        // On initial load, check connectivity and sync if online
        if (navigator.onLine) {
            console.log('App loaded, already online. Triggering sync.');
            offlineService.processSyncQueue();
        }

=======
>>>>>>> 3868989eaab8195f82dab55746bbd75330cd47ec
        // 1. Browser native events for quick updates
        const handleOnline = () => {
            console.log('Browser event: online');
            setIsOnline(true);
<<<<<<< HEAD
            // When connection is restored, process the sync queue
            console.log('Connection restored. Triggering sync.');
            offlineService.processSyncQueue();
=======
>>>>>>> 3868989eaab8195f82dab55746bbd75330cd47ec
        };
        const handleOffline = () => {
            console.log('Browser event: offline');
            setIsOnline(false);
        };

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

<<<<<<< HEAD
        // 2. Polling mechanism to verify general internet access more frequently
        const checkConnectivity = async () => {
            try {
                // Lightweight HEAD request to the app shell. If this works,
                // the browser has network access and the frontend is reachable.
                await fetch(`/index.html?_=${Date.now()}`, {
=======
        // 2. Polling mechanism to verify actual internet access more frequently
        const checkConnectivity = async () => {
            try {
                // A lightweight HEAD request to the server's root is a good way to check.
                // The cache-busting query param ensures we don't get a stale result.
                await fetch(`/?_=${new Date().getTime()}`, {
>>>>>>> 3868989eaab8195f82dab55746bbd75330cd47ec
                    method: 'HEAD',
                    cache: 'no-store',
                });

<<<<<<< HEAD
                setIsOnline(currentStatus => {
                    if (!currentStatus) {
                        console.log('Polling check: now online');
                        console.log('Connection restored (via polling). Triggering sync.');
                        offlineService.processSyncQueue();
                    }
                    return true;
                });
            } catch (error) {
=======
                // If the request succeeds, we are online.
                setIsOnline(currentStatus => {
                    if (!currentStatus) console.log('Polling check: now online');
                    return true;
                });
            } catch (error) {
                // If fetch throws an error, it's a network issue.
>>>>>>> 3868989eaab8195f82dab55746bbd75330cd47ec
                setIsOnline(currentStatus => {
                    if (currentStatus) console.log('Polling check: now offline');
                    return false;
                });
            }
        };

<<<<<<< HEAD
        // Run an immediate connectivity check, then poll every 3 seconds.
        checkConnectivity();
=======
        // Check every 3 seconds, as requested for a shorter interval.
>>>>>>> 3868989eaab8195f82dab55746bbd75330cd47ec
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