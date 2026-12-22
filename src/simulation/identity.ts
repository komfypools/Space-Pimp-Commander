export type HostDisposition = "cooperative" | "wary" | "resistant";

export interface HostIdentity {
  id: string;
  name: string;
  occupation: string;
  disposition: HostDisposition;
  /** The host's own persistent memories; inhabitation never replaces them. */
  memories: string[];
  skills: Record<string, number>;
  inventory: string[];
  relationships: Record<string, number>;
  reputation: number;
  inhabited: boolean;
  /** Count of completed inhabitation sessions, retained with the host. */
  inhabitationCount: number;
}

export interface ArchonIdentity {
  id: string;
  name: string;
  memories: string[];
  /** Items carried by the slug rather than by its current host. */
  carriedItems: string[];
}

export interface IdentitySnapshot {
  archon: ArchonIdentity;
  hosts: HostIdentity[];
  activeHostId: string | null;
}

export type InhabitationResult =
  | { ok: true; host: HostIdentity }
  | { ok: false; reason: "already-inhabiting" | "host-not-found" | "host-unavailable" };

export type DepartureResult =
  | { ok: true; host: HostIdentity }
  | { ok: false; reason: "not-inhabiting" };

const cloneHost = (host: HostIdentity): HostIdentity => ({
  ...host,
  memories: [...host.memories],
  skills: { ...host.skills },
  inventory: [...host.inventory],
  relationships: { ...host.relationships },
});

/**
 * Small deterministic identity model. The Archon controls a host while
 * inhabiting it, but the host remains a separate persistent person.
 */
export class IdentitySimulation {
  readonly archon: ArchonIdentity;
  private readonly hostRecords = new Map<string, HostIdentity>();
  private activeHostId: string | null = null;

  constructor(archon: ArchonIdentity, hosts: HostIdentity[]) {
    this.archon = {
      ...archon,
      memories: [...archon.memories],
      carriedItems: [...archon.carriedItems],
    };
    for (const host of hosts) {
      if (this.hostRecords.has(host.id)) throw new Error(`Duplicate host id: ${host.id}`);
      this.hostRecords.set(host.id, cloneHost(host));
    }
  }

  get activeHost(): HostIdentity | null {
    const host = this.activeHostId ? this.hostRecords.get(this.activeHostId) : undefined;
    return host ? cloneHost(host) : null;
  }

  get isSlugExposed(): boolean {
    return this.activeHostId === null;
  }

  getHost(id: string): HostIdentity | null {
    const host = this.hostRecords.get(id);
    return host ? cloneHost(host) : null;
  }

  listHosts(): HostIdentity[] {
    return [...this.hostRecords.values()].map(cloneHost);
  }

  inhabit(hostId: string): InhabitationResult {
    if (this.activeHostId) return { ok: false, reason: "already-inhabiting" };
    const host = this.hostRecords.get(hostId);
    if (!host) return { ok: false, reason: "host-not-found" };
    if (host.inhabited) return { ok: false, reason: "host-unavailable" };
    host.inhabited = true;
    host.inhabitationCount += 1;
    this.activeHostId = host.id;
    return { ok: true, host: cloneHost(host) };
  }

  leaveHost(): DepartureResult {
    if (!this.activeHostId) return { ok: false, reason: "not-inhabiting" };
    const host = this.hostRecords.get(this.activeHostId);
    if (!host) throw new Error("Active host record is missing.");
    host.inhabited = false;
    this.activeHostId = null;
    return { ok: true, host: cloneHost(host) };
  }

  /** Simulated host-owned activity persists independently of Archon identity. */
  recordHostMemory(hostId: string, memory: string): boolean {
    const host = this.hostRecords.get(hostId);
    if (!host || !memory.trim()) return false;
    host.memories.push(memory.trim());
    return true;
  }

  snapshot(): IdentitySnapshot {
    return {
      archon: {
        ...this.archon,
        memories: [...this.archon.memories],
        carriedItems: [...this.archon.carriedItems],
      },
      hosts: this.listHosts(),
      activeHostId: this.activeHostId,
    };
  }
}

/** A deliberately small first resident, with state useful for persistence tests. */
export const createBootyBayIdentitySimulation = () =>
  new IdentitySimulation(
    {
      id: "archon.player",
      name: "The Drifter",
      memories: ["Awoke beneath the Bustoria sky."],
      carriedItems: ["brass slug harness"],
    },
    [
      {
        id: "npc.marlow",
        name: "Marlow Finch",
        occupation: "saloon keeper",
        disposition: "wary",
        memories: ["Built a life at the Loose Goose.", "Still owes the water-tower mechanic a favor."],
        skills: { bartending: 4, negotiation: 2 },
        inventory: ["saloon keys", "ledger", "family photograph"],
        relationships: { "npc.tavi": 35 },
        reputation: 12,
        inhabited: false,
        inhabitationCount: 0,
      },
    ],
  );
