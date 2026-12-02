import { FamilyUndoNotFoundError } from "@/model/copy/errors";
import { type FamilyCopyRef, type FamilyExitPlan, type FamilySummary, familySummary, planFamilyExit } from "@/model/copy/family";
import { SteamNotConnectedError } from "@/model/store/errors";
import { type RelativeAge, relativeAge } from "@/model/store/relative-age";
import type { SourceSummary } from "@/model/import/import-entry";
import {
  hasPendingSteamReview,
  type MissingCopy,
  needsImportConfirmation,
  type SteamCardView,
  type SyncNotice,
  splitNotices,
} from "@/model/store/steam-sync";
import { currentFailure, noticesSince, type SyncConnection } from "@/model/store/store-connection";
import { STEAM_SLUG, type Store } from "@/model/store/store";
import {
  buildStoresOverview,
  type StoreCopyRecord,
  type StoresOverview,
  summarizeStores,
} from "@/model/store/stores-overview";
import { appDateOf, type Clock, type InstantClock } from "@/shared/clock";

export type StoreServiceDependencies = Readonly<{
  stores: Readonly<{ listAvailable(userId: string): Promise<readonly Store[]> }>;
  copies: Readonly<{
    listStoreCopies(userId: string): Promise<readonly StoreCopyRecord[]>;
    listFamilyRefs(userId: string, storeId: string): Promise<readonly FamilyCopyRef[]>;
    leaveFamily(userId: string, plan: FamilyExitPlan): Promise<void>;
    undoLeaveFamily(userId: string, copyIds: readonly string[]): Promise<number>;
  }>;
  connections: Readonly<{
    findForSync(userId: string, storeId: string): Promise<SyncConnection | null>;
    dismissNotice(userId: string, storeId: string): Promise<void>;
  }>;
  syncWriter: Readonly<{
    listSyncNotices(userId: string, storeId: string, since: string): Promise<readonly SyncNotice[]>;
    listMissingCopies(userId: string, storeId: string, accountId: string): Promise<readonly MissingCopy[]>;
    disconnect(userId: string, storeId: string): Promise<void>;
  }>;
  /** La revisión abierta de Importar: dice si hay juegos de Steam esperando confirmación. */
  imports: Readonly<{ summarizeSources(userId: string): Promise<readonly SourceSummary[]> }>;
  clock: Clock & InstantClock;
}>;

/** Todo lo que muestra `/stores`. */
export type StoresView = Readonly<{
  overview: StoresOverview;
  steam: SteamCardView | null;
  family: FamilySummary;
}>;

export type FamilyExit = Readonly<{ copyIds: readonly string[]; titles: readonly string[] }>;

export type StoreService = Readonly<{
  getStoresView(userId: string): Promise<StoresView>;
  dismissSyncNotice(userId: string): Promise<StoresView>;
  /** Olvida la cuenta y lo traído de Steam sin confirmar; las copias de la biblioteca quedan (spec «Desconectar Steam»). */
  disconnectSteam(userId: string): Promise<void>;
  leaveFamily(userId: string): Promise<FamilyExit>;
  undoLeaveFamily(userId: string, copyIds: readonly string[]): Promise<StoresView>;
}>;

export function createStoreService(deps: StoreServiceDependencies): StoreService {
  const { stores, copies, connections, syncWriter, imports, clock } = deps;

  async function steamStoreOf(userId: string): Promise<Store> {
    const store = (await stores.listAvailable(userId)).find(({ slug }) => slug === STEAM_SLUG);

    if (!store) {
      throw new SteamNotConnectedError();
    }

    return store;
  }

  async function connectedSteam(userId: string): Promise<Readonly<{ store: Store; connection: SyncConnection }>> {
    const store = await steamStoreOf(userId);
    const connection = await connections.findForSync(userId, store.id);

    if (!connection) {
      throw new SteamNotConnectedError();
    }

    return { store, connection };
  }

  function lastSyncedOf(connection: SyncConnection): RelativeAge | null {
    if (connection.lastSyncedAt === null) {
      return null;
    }

    const now = clock.now();
    const at = { instant: connection.lastSyncedAt, day: appDateOf(connection.lastSyncedAt) };
    return relativeAge(at, { instant: now.toISOString(), day: clock.today() });
  }

  async function steamCard(userId: string, store: Store, connection: SyncConnection): Promise<SteamCardView> {
    const [notices, missing, openSources] = await Promise.all([
      syncWriter.listSyncNotices(userId, store.id, noticesSince(connection)),
      syncWriter.listMissingCopies(userId, store.id, connection.accountId),
      imports.summarizeSources(userId),
    ]);

    return {
      lastSynced: lastSyncedOf(connection),
      pendingImport: needsImportConfirmation(connection.initialLoadAt !== null, hasPendingSteamReview(openSources)),
      failure: currentFailure(connection),
      notices: splitNotices(notices),
      missing,
    };
  }

  async function getStoresView(userId: string): Promise<StoresView> {
    const available = await stores.listAvailable(userId);
    const steam = available.find(({ slug }) => slug === STEAM_SLUG);
    const [records, connection, familyRefs] = await Promise.all([
      copies.listStoreCopies(userId),
      steam ? connections.findForSync(userId, steam.id) : null,
      steam ? copies.listFamilyRefs(userId, steam.id) : [],
    ]);
    const rows = records.map(({ createdAt, ...record }) => ({ ...record, createdOn: appDateOf(createdAt) }));

    return {
      overview: buildStoresOverview(available, summarizeStores(rows), connection !== null),
      steam: steam && connection ? await steamCard(userId, steam, connection) : null,
      family: familySummary(familyRefs),
    };
  }

  return {
    getStoresView,

    async dismissSyncNotice(userId) {
      const { store } = await connectedSteam(userId);
      await connections.dismissNotice(userId, store.id);
      return getStoresView(userId);
    },

    async disconnectSteam(userId) {
      const { store } = await connectedSteam(userId);
      await syncWriter.disconnect(userId, store.id);
    },

    async leaveFamily(userId) {
      const store = await steamStoreOf(userId);
      const plan = planFamilyExit(await copies.listFamilyRefs(userId, store.id), clock.today());
      await copies.leaveFamily(userId, plan);
      return { copyIds: plan.copyIds, titles: plan.titles };
    },

    async undoLeaveFamily(userId, copyIds) {
      const restored = await copies.undoLeaveFamily(userId, copyIds);

      if (restored === 0) {
        throw new FamilyUndoNotFoundError();
      }

      return getStoresView(userId);
    },
  };
}
