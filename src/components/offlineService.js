const CACHE_PREFIX = 'attendance-app-cache-';
const SYNC_QUEUE_KEY = 'attendance-app-sync-queue';
const MAX_RETRIES = 3;
const RETRY_DELAY = 2000; // 2 seconds

/**
 * Gets a value from localStorage.
 * @param {string} key The key for the data.
 * @returns {any | null} The parsed data or null if not found.
 */
export const getCachedData = (key) => {
    try {
        const item = localStorage.getItem(`${CACHE_PREFIX}${key}`);

        if (item === null) {
            return null;
        }

        return JSON.parse(item);
    } catch (error) {
        console.error(
            `Error getting and parsing cached data for key "${key}". ` +
            `The data in localStorage may be corrupted.`,
            error
        );
        return null;
    }
};

/**
 * Sets a value in localStorage.
 * @param {string} key The key for the data.
 * @param {any} value The data to store.
 */
export const setCachedData = (key, value) => {
    try {
        const item = JSON.stringify(value);
        localStorage.setItem(`${CACHE_PREFIX}${key}`, item);
    } catch (error) {
        if (error.name === 'QuotaExceededError') {
            console.error(
                `FATAL: localStorage quota exceeded for key "${key}". ` +
                `The sync queue or cache is too large and must be cleared or reduced. ` +
                `Consider implementing a data eviction strategy.`
            );
            // Optionally, dispatch a global event to notify the UI
            window.dispatchEvent(new Event('storage-quota-exceeded'));
        } else {
            console.error(`Error setting cached data for key "${key}":`, error);
        }
    }
};

/**
 * Gets cached periods/slots for a faculty member for a given day.
 * @param {string} facultyId The faculty ID.
 * @param {string} date The date string (YYYY-MM-DD).
 * @returns {Array|Object|null} The cached periods/slots or null.
 */
export const getCachedPeriods = (facultyId, date) => {
    const key = `periods_${facultyId}_${date}`;
    return getCachedData(key);
};

/**
 * Sets cached periods/slots for a faculty member for a given day.
 * @param {string} facultyId The faculty ID.
 * @param {string} date The date string (YYYY-MM-DD).
 * @param {Array|Object} periods The periods/slots data to cache.
 */
export const setCachedPeriods = (facultyId, date, periods) => {
    const key = `periods_${facultyId}_${date}`;
    setCachedData(key, periods);
};

/**
 * Adds an item to the synchronization queue.
 * This is for actions performed while offline that need to be sent to the server later.
 * @param {object} syncItem The item to be synced. Should contain endpoint, payload, etc.
 * @returns {string} The unique ID of the queue item
 */
export const addToSyncQueue = (syncItem) => {
    const queue = getCachedData(SYNC_QUEUE_KEY) || [];
    
    // Add timestamp, unique ID, and retry counter to each item
    const queueItem = {
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        timestamp: new Date().toISOString(),
        retries: 0,
        maxRetries: MAX_RETRIES,
        lastAttempt: null,
        error: null,
        ...syncItem
    };
    
    queue.push(queueItem);
    setCachedData(SYNC_QUEUE_KEY, queue);
    
    console.log(`📝 Item added to sync queue: ${queueItem.id}`, queueItem);
    return queueItem.id;
};

/**
 * Updates a queue item's retry count and status.
 * @param {string} itemId The ID of the item to update
 * @param {object} updates Fields to update (retries, lastAttempt, error, etc.)
 */
export const updateQueueItem = (itemId, updates) => {
    const queue = getCachedData(SYNC_QUEUE_KEY) || [];
    const index = queue.findIndex(item => item.id === itemId);
    
    if (index !== -1) {
        queue[index] = {
            ...queue[index],
            ...updates,
            lastAttempt: new Date().toISOString()
        };
        setCachedData(SYNC_QUEUE_KEY, queue);
    }
};

/**
 * Removes a single item from the queue by ID.
 * @param {string} itemId The ID of the item to remove
 */
export const removeFromSyncQueue = (itemId) => {
    const queue = getCachedData(SYNC_QUEUE_KEY) || [];
    const filtered = queue.filter(item => item.id !== itemId);
    setCachedData(SYNC_QUEUE_KEY, filtered);
    console.log(`✅ Item removed from sync queue: ${itemId}`);
};

/**
 * Retrieves the entire synchronization queue.
 * @returns {Array<object>} The sync queue.
 */
export const getSyncQueue = () => {
    return getCachedData(SYNC_QUEUE_KEY) || [];
};

/**
 * Gets only pending items (not yet successfully synced).
 * @returns {Array<object>} Items that still need to be synced
 */
export const getPendingItems = () => {
    const queue = getSyncQueue();
    return queue.filter(item => !item.synced);
};

/**
 * Gets the count of pending items.
 * @returns {number} Number of pending items
 */
export const getPendingCount = () => {
    return getPendingItems().length;
};

/**
 * Clears the synchronization queue.
 */
export const clearSyncQueue = () => {
    localStorage.removeItem(`${CACHE_PREFIX}${SYNC_QUEUE_KEY}`);
    console.log('🗑️  Sync queue cleared');
};

/**
 * Clears only successfully synced items from the queue.
 */
export const clearSyncedItems = () => {
    const queue = getCachedData(SYNC_QUEUE_KEY) || [];
    const pending = queue.filter(item => !item.synced);
    setCachedData(SYNC_QUEUE_KEY, pending);
};

/**
 * Gets queue statistics for UI display.
 * @returns {object} Queue stats including total, pending, failed, synced counts
 */
export const getQueueStats = () => {
    const queue = getSyncQueue();
    const pending = queue.filter(item => !item.synced && item.retries < item.maxRetries);
    const failed = queue.filter(item => item.retries >= item.maxRetries);
    const synced = queue.filter(item => item.synced);
    
    return {
        total: queue.length,
        pending: pending.length,
        failed: failed.length,
        synced: synced.length
    };
};

/**
 * Processes a single item from the synchronization queue.
 * @param {object} item The queue item to process.
 */
export const processQueueItem = async (item) => {
    try {
        console.log(`🔄 Processing item: ${item.id}`, item);

        const response = await fetch(item.endpoint, {
            method: item.method || 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...item.headers,
            },
            body: JSON.stringify(item.payload),
        });

        if (response.ok) {
            console.log(`✅ Sync success for item: ${item.id}`);
            // Mark as synced or remove immediately. Removing is simpler.
            removeFromSyncQueue(item.id);
        } else {
            // Handle non-successful responses (e.g., 4xx, 5xx)
            const errorResponse = await response.text();
            console.error(`❌ Sync failed for item ${item.id}: ${response.status} ${response.statusText}`, errorResponse);
            
            updateQueueItem(item.id, {
                retries: item.retries + 1,
                error: `Server error: ${response.status} ${response.statusText}`,
            });
        }
    } catch (error) {
        // Handle network errors or other exceptions
        console.error(`❌ Network error during sync for item ${item.id}:`, error);

        updateQueueItem(item.id, {
            retries: item.retries + 1,
            error: error.message,
        });
    }
};

/**
 * Processes the entire synchronization queue.
 */
export const processSyncQueue = async () => {
    const pendingItems = getPendingItems();
    
    if (pendingItems.length === 0) {
        return;
    }
    
    console.log(`🚀 Starting sync process for ${pendingItems.length} items...`);
    
    for (const item of pendingItems) {
        if (item.retries >= item.maxRetries) {
            console.warn(`Skipping item ${item.id}, max retries reached.`);
            continue;
        }

        // Simple sequential processing. For parallel, use Promise.all.
        await processQueueItem(item);
    }
    
    console.log('🏁 Sync process finished.');
};

const offlineService = {
    getCachedData,
    setCachedData,
    addToSyncQueue,
    updateQueueItem,
    removeFromSyncQueue,
    getSyncQueue,
    getPendingItems,
    getPendingCount,
    clearSyncQueue,
    clearSyncedItems,
    getQueueStats,
    getCachedPeriods,
    setCachedPeriods,
    processSyncQueue,
    MAX_RETRIES,
    RETRY_DELAY
};

export default offlineService;