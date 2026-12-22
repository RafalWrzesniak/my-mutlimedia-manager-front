import SynchronizationService from './SynchronizationService';
import { server, http, HttpResponse, API, requestsTo } from '../../test/server';

const lists = [
  { id: 'b', listType: 'BOOK_LIST' },
  { id: 'm', listType: 'MOVIE_LIST' },
  { id: 'g', listType: 'GAME_LIST' },
];

describe('SynchronizationService', () => {
  it('builds an empty sync request when nothing is stored', () => {
    expect(SynchronizationService([]).getCurrentSyncInfo()).toEqual({
      syncInfo: { syncTimestamp: null, changedListIds: null },
      currentLists: { bookLists: [], movieLists: [], gameLists: [] },
    });
  });

  it('marks lists as synchronized and groups them by type in the sync request', () => {
    const service = SynchronizationService([]);
    service.setCurrentListsAsSynchronized(lists);

    const { syncInfo, currentLists } = service.getCurrentSyncInfo();
    expect(syncInfo.changedListIds).toEqual([]);
    expect(new Date(syncInfo.syncTimestamp).getTime()).not.toBeNaN();
    expect(currentLists).toEqual({ bookLists: [lists[0]], movieLists: [lists[1]], gameLists: [lists[2]] });
    expect(service.getLocalUserLists()).toEqual(lists);
  });

  it('clears all local sync data', () => {
    const service = SynchronizationService([]);
    service.setCurrentListsAsSynchronized(lists);
    service.clearLocalData();
    expect(service.getLocalUserLists()).toBeNull();
    expect(localStorage.getItem('syncTimestamp')).toBeNull();
  });

  describe('cache owner', () => {
    it('keeps the cache for the user who saved it', () => {
      const service = SynchronizationService([]);
      expect(service.claimLocalDataFor('sub-a')).toBe(true);
      service.setCurrentListsAsSynchronized(lists);

      expect(service.claimLocalDataFor('sub-a')).toBe(false);
      expect(service.getLocalUserLists()).toEqual(lists);
    });

    it('drops the cache of another user', () => {
      const service = SynchronizationService([]);
      service.claimLocalDataFor('sub-a');
      service.setCurrentListsAsSynchronized(lists);

      expect(service.claimLocalDataFor('sub-b')).toBe(true);
      expect(service.getLocalUserLists()).toBeNull();
      expect(localStorage.getItem('syncTimestamp')).toBeNull();
      expect(localStorage.getItem('allUserListsOwner')).toBe('sub-b');
    });

    it('drops a cache saved before the owner was stored', () => {
      const service = SynchronizationService([]);
      service.setCurrentListsAsSynchronized(lists);

      expect(service.claimLocalDataFor('sub-a')).toBe(true);
      expect(service.getLocalUserLists()).toBeNull();
    });

    it('forgets the owner when the user data is cleared', () => {
      const service = SynchronizationService([]);
      service.claimLocalDataFor('sub-a');
      service.setCurrentListsAsSynchronized(lists);
      service.clearUserData();

      expect(service.getLocalUserLists()).toBeNull();
      expect(localStorage.getItem('allUserListsOwner')).toBeNull();
    });
  });

  it('sends sync info and stores it locally once the server accepts it', async () => {
    server.use(http.post(`${API}/user/sync`, () => HttpResponse.json({})));
    const service = SynchronizationService(lists);

    service.storeAndSendSyncInfo(['b']);

    await vi.waitFor(() => expect(localStorage.getItem('allUserLists')).not.toBeNull());
    expect(requestsTo('POST', '/user/sync')[0].body).toEqual({
      syncTimestamp: localStorage.getItem('syncTimestamp'),
      changedListIds: ['b'],
    });
    expect(JSON.parse(localStorage.getItem('syncLastModifiedLists'))).toEqual(['b']);
    expect(JSON.parse(localStorage.getItem('allUserLists'))).toEqual(lists);
  });

  it('clears the local cache when the server does not accept the sync info', async () => {
    server.use(http.post(`${API}/user/sync`, () => new HttpResponse(null, { status: 500 })));
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const service = SynchronizationService(lists);
    service.setCurrentListsAsSynchronized(lists);

    await service.storeAndSendSyncInfo(['b']);

    expect(localStorage.getItem('allUserLists')).toBeNull();
    expect(localStorage.getItem('syncTimestamp')).toBeNull();
  });
});
