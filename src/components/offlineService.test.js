import offlineService, {
    setCachedData,
    getCachedData,
    addToSyncQueue,
    getSyncQueue,
    removeFromSyncQueue,
    processSyncQueue,
    clearSyncQueue,
} from './offlineService';

// Mock localStorage
const localStorageMock = (() => {
    let store = {};
    return {
        getItem: (key) => store[key] || null,
        setItem: (key, value) => {
            store[key] = value.toString();
        },
        removeItem: (key) => {
            delete store[key];
        },
        clear: () => {
            store = {};
        },
    };
})();

Object.defineProperty(window, 'localStorage', {
    value: localStorageMock,
});

// Mock fetch
global.fetch = jest.fn();

describe('offlineService', () => {
    beforeEach(() => {
        localStorageMock.clear();
        fetch.mockClear();
    });

    // Test 1: Caching data
    test('should cache and retrieve data correctly', () => {
        const key = 'test-key';
        const data = { id: 1, name: 'Test Data' };
        
        setCachedData(key, data);
        const retrieved = getCachedData(key);
        
        expect(retrieved).toEqual(data);
    });

    // Test 2: Adding item to sync queue
    test('should add an item to the sync queue with correct metadata', () => {
        const item = { endpoint: '/api/data', payload: { name: 'Test' } };
        
        const itemId = addToSyncQueue(item);
        const queue = getSyncQueue();
        
        expect(queue).toHaveLength(1);
        expect(queue[0].id).toBe(itemId);
        expect(queue[0].retries).toBe(0);
        expect(queue[0].endpoint).toBe('/api/data');
    });

    // Test 3: Removing item from sync queue
    test('should remove an item from the sync queue', () => {
        const item = { endpoint: '/api/data', payload: { name: 'Test' } };
        const itemId = addToSyncQueue(item);
        
        removeFromSyncQueue(itemId);
        const queue = getSyncQueue();
        
        expect(queue).toHaveLength(0);
    });

    // Test 4: Processing sync queue with a successful request
    test('should process the sync queue and remove successful items', async () => {
        fetch.mockResolvedValueOnce({
            ok: true,
            status: 200,
            json: async () => ({ success: true }),
        });

        const item = { endpoint: '/api/success', payload: { value: '123' } };
        addToSyncQueue(item);

        await processSyncQueue();

        const queue = getSyncQueue();
        expect(fetch).toHaveBeenCalledTimes(1);
        expect(queue).toHaveLength(0);
    });

    // Test 5: Processing sync queue with a failed request
    test('should process the sync queue and update failed items', async () => {
        fetch.mockResolvedValueOnce({
            ok: false,
            status: 500,
            statusText: 'Internal Server Error',
            text: async () => 'Server Error',
        });

        const item = { endpoint: '/api/fail', payload: { value: '456' } };
        const itemId = addToSyncQueue(item);

        await processSyncQueue();
        
        const queue = getSyncQueue();
        expect(fetch).toHaveBeenCalledTimes(1);
        expect(queue).toHaveLength(1);
        expect(queue[0].id).toBe(itemId);
        expect(queue[0].retries).toBe(1);
        expect(queue[0].error).toContain('Server error: 500');
    });

    // Test 6: Clearing the sync queue
    test('should clear the entire sync queue', () => {
        addToSyncQueue({ endpoint: '/api/data1' });
        addToSyncQueue({ endpoint: '/api/data2' });

        clearSyncQueue();
        const queue = getSyncQueue();

        expect(queue).toHaveLength(0);
    });

    // Test 7: Handling network errors during sync
    test('should handle network errors and update retry count', async () => {
        fetch.mockRejectedValueOnce(new TypeError('Failed to fetch'));

        const item = { endpoint: '/api/network-error', payload: {} };
        const itemId = addToSyncQueue(item);

        await processSyncQueue();

        const queue = getSyncQueue();
        expect(fetch).toHaveBeenCalledTimes(1);
        expect(queue).toHaveLength(1);
        expect(queue[0].id).toBe(itemId);
        expect(queue[0].retries).toBe(1);
        expect(queue[0].error).toBe('Failed to fetch');
    });

    // Test 8: Max retries logic
    test('should not process an item that has reached max retries', async () => {
        const item = { endpoint: '/api/max-retries', retries: 3, maxRetries: 3 };
        addToSyncQueue(item);

        await processSyncQueue();
        
        // Fetch should not be called because retries >= maxRetries
        expect(fetch).not.toHaveBeenCalled(); 
    });
});
