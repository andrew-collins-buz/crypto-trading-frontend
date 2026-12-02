import { expect } from "chai";
import { ethers } from "hardhat";
import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

describe("PredictionRegistry", () => {
  let registry: Awaited<ReturnType<Awaited<ReturnType<typeof ethers.getContractFactory>>["deploy"]>>;
  let owner: HardhatEthersSigner;
  let submitter: HardhatEthersSigner;
  let stranger: HardhatEthersSigner;
  let wallet: HardhatEthersSigner;

  const modelVersion = "phase0-stub-v0";
  const metadataHash = ethers.id('{"riskScore":null,"phase":0}');

  beforeEach(async () => {
    [owner, submitter, stranger, wallet] = await ethers.getSigners();
    const Factory = await ethers.getContractFactory("PredictionRegistry");
    registry = await Factory.deploy(submitter.address);
    await registry.waitForDeployment();
  });

  it("sets owner and initial submitter", async () => {
    expect(await registry.owner()).to.equal(owner.address);
    expect(await registry.authorizedSubmitters(submitter.address)).to.equal(true);
  });

  it("records a prediction from authorized submitter", async () => {
    const predictionId = ethers.id("pred-1");
    await expect(
      registry
        .connect(submitter)
        .recordPrediction(predictionId, wallet.address, modelVersion, metadataHash)
    ).to.emit(registry, "PredictionRecorded");

    const record = await registry.getPrediction(predictionId);
    expect(record.wallet).to.equal(wallet.address);
    expect(record.modelVersion).to.equal(modelVersion);
    expect(record.metadataHash).to.equal(metadataHash);
    expect(record.submitter).to.equal(submitter.address);
    expect(record.exists).to.equal(true);
    expect(await registry.predictionCount()).to.equal(1n);
  });

  it("rejects unauthorized submitters", async () => {
    const predictionId = ethers.id("pred-2");
    await expect(
      registry
        .connect(stranger)
        .recordPrediction(predictionId, wallet.address, modelVersion, metadataHash)
    ).to.be.revertedWithCustomError(registry, "NotAuthorized");
  });

  it("rejects duplicate prediction ids", async () => {
    const predictionId = ethers.id("pred-dup");
    await registry
      .connect(submitter)
      .recordPrediction(predictionId, wallet.address, modelVersion, metadataHash);
    await expect(
      registry
        .connect(submitter)
        .recordPrediction(predictionId, wallet.address, modelVersion, metadataHash)
    ).to.be.revertedWithCustomError(registry, "PredictionAlreadyExists");
  });

  it("allows owner to toggle submitters", async () => {
    await registry.connect(owner).setSubmitter(stranger.address, true);
    expect(await registry.authorizedSubmitters(stranger.address)).to.equal(true);
    const predictionId = ethers.id("pred-3");
    await registry
      .connect(stranger)
      .recordPrediction(predictionId, wallet.address, modelVersion, metadataHash);
    expect(await registry.predictionCount()).to.equal(1n);
  });

  it("reverts getPrediction for unknown id", async () => {
    await expect(registry.getPrediction(ethers.id("missing"))).to.be.revertedWithCustomError(
      registry,
      "PredictionNotFound"
    );
  });
});
