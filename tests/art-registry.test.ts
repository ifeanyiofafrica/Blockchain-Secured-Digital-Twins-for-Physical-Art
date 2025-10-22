import { describe, it, expect, beforeEach } from "vitest";
import { stringAsciiCV, uintCV, buffCV, principalCV } from "@stacks/transactions";

const ERR_NOT_AUTHORIZED = 100;
const ERR_ART_ALREADY_REGISTERED = 101;
const ERR_INVALID_HASH = 102;
const ERR_NFT_MINT_FAILED = 103;
const ERR_INVALID_TITLE = 104;
const ERR_INVALID_DESCRIPTION = 105;
const ERR_INVALID_CREATION_YEAR = 106;
const ERR_INVALID_MEDIUM = 107;
const ERR_INVALID_DIMENSIONS = 108;
const ERR_ART_NOT_FOUND = 109;
const ERR_NOT_OWNER = 110;
const ERR_INVALID_METADATA = 111;
const ERR_VERIFICATION_FAILED = 112;
const ERR_ALREADY_VERIFIED = 113;
const ERR_INVALID_ORACLE = 114;
const ERR_MAX_ART_EXCEEDED = 115;
const ERR_INVALID_UPDATE_PARAM = 116;
const ERR_UPDATE_NOT_ALLOWED = 117;
const ERR_INVALID_STATUS = 118;
const ERR_INVALID_TIMESTAMP = 119;
const ERR_ORACLE_NOT_SET = 120;

interface ArtMetadata {
  title: string;
  description: string;
  artist: string;
  creationYear: number;
  medium: string;
  dimensions: string;
  physicalHash: Buffer;
  registrationTimestamp: number;
  verified: boolean;
  owner: string;
  status: string;
}

interface ArtUpdate {
  updateTitle: string;
  updateDescription: string;
  updateTimestamp: number;
  updater: string;
}

interface Result<T> {
  ok: boolean;
  value: T;
}

class ArtRegistryMock {
  state: {
    nextArtId: number;
    maxArt: number;
    registrationFee: number;
    oracleContract: string | null;
    contractStatus: boolean;
    artHashRegistry: Map<string, number>;
    artMetadata: Map<number, ArtMetadata>;
    artUpdates: Map<number, ArtUpdate>;
  } = {
    nextArtId: 0,
    maxArt: 10000,
    registrationFee: 500,
    oracleContract: null,
    contractStatus: true,
    artHashRegistry: new Map(),
    artMetadata: new Map(),
    artUpdates: new Map(),
  };
  blockHeight: number = 0;
  caller: string = "ST1ARTIST";
  contractOwner: string = "ST1OWNER";
  stxTransfers: Array<{ amount: number; from: string; to: string }> = [];

  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      nextArtId: 0,
      maxArt: 10000,
      registrationFee: 500,
      oracleContract: null,
      contractStatus: true,
      artHashRegistry: new Map(),
      artMetadata: new Map(),
      artUpdates: new Map(),
    };
    this.blockHeight = 0;
    this.caller = "ST1ARTIST";
    this.contractOwner = "ST1OWNER";
    this.stxTransfers = [];
  }

  setOracleContract(contractPrincipal: string): Result<boolean> {
    if (this.caller !== this.contractOwner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (contractPrincipal === this.caller) return { ok: false, value: ERR_INVALID_ORACLE };
    if (this.state.oracleContract !== null) return { ok: false, value: ERR_ALREADY_VERIFIED };
    this.state.oracleContract = contractPrincipal;
    return { ok: true, value: true };
  }

  setMaxArt(newMax: number): Result<boolean> {
    if (this.caller !== this.contractOwner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (newMax <= 0) return { ok: false, value: ERR_INVALID_UPDATE_PARAM };
    this.state.maxArt = newMax;
    return { ok: true, value: true };
  }

  setRegistrationFee(newFee: number): Result<boolean> {
    if (this.caller !== this.contractOwner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (newFee < 0) return { ok: false, value: ERR_INVALID_UPDATE_PARAM };
    this.state.registrationFee = newFee;
    return { ok: true, value: true };
  }

  toggleContractStatus(): Result<boolean> {
    if (this.caller !== this.contractOwner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.state.contractStatus = !this.state.contractStatus;
    return { ok: true, value: this.state.contractStatus };
  }

  registerArt(
    title: string,
    description: string,
    creationYear: number,
    medium: string,
    dimensions: string,
    physicalHash: Buffer
  ): Result<number> {
    if (!this.state.contractStatus) return { ok: false, value: ERR_INVALID_STATUS };
    if (this.state.nextArtId >= this.state.maxArt) return { ok: false, value: ERR_MAX_ART_EXCEEDED };
    if (physicalHash.length === 0) return { ok: false, value: ERR_INVALID_HASH };
    if (title.length === 0 || title.length > 100) return { ok: false, value: ERR_INVALID_TITLE };
    if (description.length > 500) return { ok: false, value: ERR_INVALID_DESCRIPTION };
    if (creationYear <= 0 || creationYear > 2100) return { ok: false, value: ERR_INVALID_CREATION_YEAR };
    if (medium.length === 0 || medium.length > 50) return { ok: false, value: ERR_INVALID_MEDIUM };
    if (dimensions.length > 30) return { ok: false, value: ERR_INVALID_DIMENSIONS };
    const hashStr = physicalHash.toString("hex");
    if (this.state.artHashRegistry.has(hashStr)) return { ok: false, value: ERR_ART_ALREADY_REGISTERED };
    if (!this.state.oracleContract) return { ok: false, value: ERR_ORACLE_NOT_SET };
    this.stxTransfers.push({ amount: this.state.registrationFee, from: this.caller, to: this.contractOwner });
    const id = this.state.nextArtId;
    this.state.artMetadata.set(id, {
      title,
      description,
      artist: this.caller,
      creationYear,
      medium,
      dimensions,
      physicalHash,
      registrationTimestamp: this.blockHeight,
      verified: false,
      owner: this.caller,
      status: "active",
    });
    this.state.artHashRegistry.set(hashStr, id);
    this.state.nextArtId++;
    return { ok: true, value: id };
  }

  verifyArt(artId: number, verificationHash: Buffer): Result<boolean> {
    if (this.caller !== this.state.oracleContract) return { ok: false, value: ERR_NOT_AUTHORIZED };
    const art = this.state.artMetadata.get(artId);
    if (!art) return { ok: false, value: ERR_ART_NOT_FOUND };
    if (art.verified) return { ok: false, value: ERR_ALREADY_VERIFIED };
    if (!art.physicalHash.equals(verificationHash)) return { ok: false, value: ERR_VERIFICATION_FAILED };
    this.state.artMetadata.set(artId, { ...art, verified: true });
    return { ok: true, value: true };
  }

  updateArtMetadata(artId: number, newTitle: string, newDescription: string): Result<boolean> {
    const art = this.state.artMetadata.get(artId);
    if (!art) return { ok: false, value: ERR_ART_NOT_FOUND };
    if (this.caller !== art.owner) return { ok: false, value: ERR_NOT_OWNER };
    if (newTitle.length === 0 || newTitle.length > 100) return { ok: false, value: ERR_INVALID_TITLE };
    if (newDescription.length > 500) return { ok: false, value: ERR_INVALID_DESCRIPTION };
    this.state.artMetadata.set(artId, { ...art, title: newTitle, description: newDescription });
    this.state.artUpdates.set(artId, {
      updateTitle: newTitle,
      updateDescription: newDescription,
      updateTimestamp: this.blockHeight,
      updater: this.caller,
    });
    return { ok: true, value: true };
  }

  transferArtOwnership(artId: number, newOwner: string): Result<boolean> {
    const art = this.state.artMetadata.get(artId);
    if (!art) return { ok: false, value: ERR_ART_NOT_FOUND };
    if (this.caller !== art.owner) return { ok: false, value: ERR_NOT_OWNER };
    if (!art.verified) return { ok: false, value: ERR_VERIFICATION_FAILED };
    this.state.artMetadata.set(artId, { ...art, owner: newOwner });
    return { ok: true, value: true };
  }

  setArtStatus(artId: number, newStatus: string): Result<boolean> {
    const art = this.state.artMetadata.get(artId);
    if (!art) return { ok: false, value: ERR_ART_NOT_FOUND };
    if (this.caller !== art.owner) return { ok: false, value: ERR_NOT_OWNER };
    if (!["active", "inactive", "disputed"].includes(newStatus)) return { ok: false, value: ERR_INVALID_STATUS };
    this.state.artMetadata.set(artId, { ...art, status: newStatus });
    return { ok: true, value: true };
  }

  getArtDetails(artId: number): ArtMetadata | null {
    return this.state.artMetadata.get(artId) || null;
  }

  getArtByHash(hash: Buffer): number | null {
    return this.state.artHashRegistry.get(hash.toString("hex")) || null;
  }

  getArtUpdates(artId: number): ArtUpdate | null {
    return this.state.artUpdates.get(artId) || null;
  }

  isArtRegistered(hash: Buffer): boolean {
    return this.state.artHashRegistry.has(hash.toString("hex"));
  }

  getNextArtId(): Result<number> {
    return { ok: true, value: this.state.nextArtId };
  }

  getContractStatus(): Result<boolean> {
    return { ok: true, value: this.state.contractStatus };
  }
}

describe("ArtRegistry", () => {
  let contract: ArtRegistryMock;

  beforeEach(() => {
    contract = new ArtRegistryMock();
    contract.reset();
  });

  it("registers art successfully", () => {
    contract.caller = contract.contractOwner;
    contract.setOracleContract("ST2ORACLE");
    contract.caller = "ST1ARTIST";
    const physicalHash = Buffer.from("hash12345678901234567890123456789012", "utf8");
    const result = contract.registerArt("Mona Lisa", "Famous painting", 1503, "Oil on canvas", "77x53 cm", physicalHash);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(0);
    const art = contract.getArtDetails(0);
    expect(art?.title).toBe("Mona Lisa");
    expect(art?.description).toBe("Famous painting");
    expect(art?.artist).toBe("ST1ARTIST");
    expect(art?.creationYear).toBe(1503);
    expect(art?.medium).toBe("Oil on canvas");
    expect(art?.dimensions).toBe("77x53 cm");
    expect(art?.physicalHash).toEqual(physicalHash);
    expect(art?.verified).toBe(false);
    expect(art?.owner).toBe("ST1ARTIST");
    expect(art?.status).toBe("active");
    expect(contract.stxTransfers).toEqual([{ amount: 500, from: "ST1ARTIST", to: "ST1OWNER" }]);
  });

  it("rejects duplicate art hash", () => {
    contract.caller = contract.contractOwner;
    contract.setOracleContract("ST2ORACLE");
    contract.caller = "ST1ARTIST";
    const physicalHash = Buffer.from("hash12345678901234567890123456789012", "utf8");
    contract.registerArt("Mona Lisa", "Famous painting", 1503, "Oil on canvas", "77x53 cm", physicalHash);
    const result = contract.registerArt("Duplicate", "Test", 2020, "Digital", "100x100", physicalHash);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_ART_ALREADY_REGISTERED);
  });

  it("rejects registration without oracle", () => {
    const physicalHash = Buffer.from("hash12345678901234567890123456789012", "utf8");
    const result = contract.registerArt("NoOracle", "Test", 2020, "Digital", "100x100", physicalHash);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_ORACLE_NOT_SET);
  });

  it("rejects invalid title", () => {
    contract.caller = contract.contractOwner;
    contract.setOracleContract("ST2ORACLE");
    contract.caller = "ST1ARTIST";
    const physicalHash = Buffer.from("hash12345678901234567890123456789012", "utf8");
    const result = contract.registerArt("", "Famous painting", 1503, "Oil on canvas", "77x53 cm", physicalHash);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_TITLE);
  });

  it("verifies art successfully", () => {
    contract.caller = contract.contractOwner;
    contract.setOracleContract("ST2ORACLE");
    contract.caller = "ST1ARTIST";
    const physicalHash = Buffer.from("hash12345678901234567890123456789012", "utf8");
    contract.registerArt("Mona Lisa", "Famous painting", 1503, "Oil on canvas", "77x53 cm", physicalHash);
    contract.caller = "ST2ORACLE";
    const result = contract.verifyArt(0, physicalHash);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const art = contract.getArtDetails(0);
    expect(art?.verified).toBe(true);
  });

  it("rejects verification by non-oracle", () => {
    contract.caller = contract.contractOwner;
    contract.setOracleContract("ST2ORACLE");
    contract.caller = "ST1ARTIST";
    const physicalHash = Buffer.from("hash12345678901234567890123456789012", "utf8");
    contract.registerArt("Mona Lisa", "Famous painting", 1503, "Oil on canvas", "77x53 cm", physicalHash);
    const result = contract.verifyArt(0, physicalHash);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("updates art metadata successfully", () => {
    contract.caller = contract.contractOwner;
    contract.setOracleContract("ST2ORACLE");
    contract.caller = "ST1ARTIST";
    const physicalHash = Buffer.from("hash12345678901234567890123456789012", "utf8");
    contract.registerArt("Old Title", "Old Desc", 1503, "Oil on canvas", "77x53 cm", physicalHash);
    const result = contract.updateArtMetadata(0, "New Title", "New Desc");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const art = contract.getArtDetails(0);
    expect(art?.title).toBe("New Title");
    expect(art?.description).toBe("New Desc");
    const update = contract.getArtUpdates(0);
    expect(update?.updateTitle).toBe("New Title");
    expect(update?.updateDescription).toBe("New Desc");
    expect(update?.updater).toBe("ST1ARTIST");
  });

  it("rejects update by non-owner", () => {
    contract.caller = contract.contractOwner;
    contract.setOracleContract("ST2ORACLE");
    contract.caller = "ST1ARTIST";
    const physicalHash = Buffer.from("hash12345678901234567890123456789012", "utf8");
    contract.registerArt("Mona Lisa", "Famous painting", 1503, "Oil on canvas", "77x53 cm", physicalHash);
    contract.caller = "ST3FAKE";
    const result = contract.updateArtMetadata(0, "New Title", "New Desc");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_OWNER);
  });

  it("transfers ownership successfully", () => {
    contract.caller = contract.contractOwner;
    contract.setOracleContract("ST2ORACLE");
    contract.caller = "ST1ARTIST";
    const physicalHash = Buffer.from("hash12345678901234567890123456789012", "utf8");
    contract.registerArt("Mona Lisa", "Famous painting", 1503, "Oil on canvas", "77x53 cm", physicalHash);
    contract.caller = "ST2ORACLE";
    contract.verifyArt(0, physicalHash);
    contract.caller = "ST1ARTIST";
    const result = contract.transferArtOwnership(0, "ST4NEWOWNER");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const art = contract.getArtDetails(0);
    expect(art?.owner).toBe("ST4NEWOWNER");
  });

  it("rejects transfer if not verified", () => {
    contract.caller = contract.contractOwner;
    contract.setOracleContract("ST2ORACLE");
    contract.caller = "ST1ARTIST";
    const physicalHash = Buffer.from("hash12345678901234567890123456789012", "utf8");
    contract.registerArt("Mona Lisa", "Famous painting", 1503, "Oil on canvas", "77x53 cm", physicalHash);
    const result = contract.transferArtOwnership(0, "ST4NEWOWNER");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_VERIFICATION_FAILED);
  });

  it("sets art status successfully", () => {
    contract.caller = contract.contractOwner;
    contract.setOracleContract("ST2ORACLE");
    contract.caller = "ST1ARTIST";
    const physicalHash = Buffer.from("hash12345678901234567890123456789012", "utf8");
    contract.registerArt("Mona Lisa", "Famous painting", 1503, "Oil on canvas", "77x53 cm", physicalHash);
    const result = contract.setArtStatus(0, "inactive");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const art = contract.getArtDetails(0);
    expect(art?.status).toBe("inactive");
  });

  it("rejects invalid status", () => {
    contract.caller = contract.contractOwner;
    contract.setOracleContract("ST2ORACLE");
    contract.caller = "ST1ARTIST";
    const physicalHash = Buffer.from("hash12345678901234567890123456789012", "utf8");
    contract.registerArt("Mona Lisa", "Famous painting", 1503, "Oil on canvas", "77x53 cm", physicalHash);
    const result = contract.setArtStatus(0, "invalid");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_STATUS);
  });

  it("toggles contract status successfully", () => {
    contract.caller = contract.contractOwner;
    const result = contract.toggleContractStatus();
    expect(result.ok).toBe(true);
    expect(result.value).toBe(false);
    expect(contract.state.contractStatus).toBe(false);
  });

  it("rejects toggle by non-owner", () => {
    const result = contract.toggleContractStatus();
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("sets registration fee successfully", () => {
    contract.caller = contract.contractOwner;
    contract.setOracleContract("ST2ORACLE");
    const result = contract.setRegistrationFee(1000);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.registrationFee).toBe(1000);
    contract.caller = "ST1ARTIST";
    const physicalHash = Buffer.from("hash12345678901234567890123456789012", "utf8");
    contract.registerArt("Mona Lisa", "Famous painting", 1503, "Oil on canvas", "77x53 cm", physicalHash);
    expect(contract.stxTransfers).toEqual([{ amount: 1000, from: "ST1ARTIST", to: "ST1OWNER" }]);
  });

  it("gets next art id correctly", () => {
    contract.caller = contract.contractOwner;
    contract.setOracleContract("ST2ORACLE");
    contract.caller = "ST1ARTIST";
    const physicalHash = Buffer.from("hash12345678901234567890123456789012", "utf8");
    contract.registerArt("Art1", "Desc1", 2000, "Medium1", "Dim1", physicalHash);
    const result = contract.getNextArtId();
    expect(result.ok).toBe(true);
    expect(result.value).toBe(1);
  });

  it("checks if art is registered correctly", () => {
    contract.caller = contract.contractOwner;
    contract.setOracleContract("ST2ORACLE");
    contract.caller = "ST1ARTIST";
    const physicalHash = Buffer.from("hash12345678901234567890123456789012", "utf8");
    contract.registerArt("Mona Lisa", "Famous painting", 1503, "Oil on canvas", "77x53 cm", physicalHash);
    expect(contract.isArtRegistered(physicalHash)).toBe(true);
    const otherHash = Buffer.from("otherhash", "utf8");
    expect(contract.isArtRegistered(otherHash)).toBe(false);
  });

  it("rejects registration with max art exceeded", () => {
    contract.caller = contract.contractOwner;
    contract.setOracleContract("ST2ORACLE");
    contract.setMaxArt(1);
    contract.caller = "ST1ARTIST";
    const physicalHash1 = Buffer.from("hash1", "utf8");
    contract.registerArt("Art1", "Desc1", 2000, "Medium1", "Dim1", physicalHash1);
    const physicalHash2 = Buffer.from("hash2", "utf8");
    const result = contract.registerArt("Art2", "Desc2", 2001, "Medium2", "Dim2", physicalHash2);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_MAX_ART_EXCEEDED);
  });

  it("sets oracle contract successfully", () => {
    contract.caller = contract.contractOwner;
    const result = contract.setOracleContract("ST2ORACLE");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.oracleContract).toBe("ST2ORACLE");
  });

  it("rejects invalid oracle contract", () => {
    contract.caller = contract.contractOwner;
    const result = contract.setOracleContract(contract.caller);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_ORACLE);
  });
});