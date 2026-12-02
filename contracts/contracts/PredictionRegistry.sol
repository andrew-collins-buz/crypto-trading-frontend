// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title PredictionRegistry
 * @notice Stores verifiable references to off-chain AI assessment results.
 * @dev Does NOT store PII, full model outputs, or training datasets.
 *      Phase 0: structure ready for Phase 1 ML inference hashes.
 */
contract PredictionRegistry {
    address public owner;
    mapping(address => bool) public authorizedSubmitters;

    struct PredictionRecord {
        bytes32 predictionId;
        address wallet;
        string modelVersion;
        bytes32 metadataHash;
        uint64 recordedAt;
        address submitter;
        bool exists;
    }

    mapping(bytes32 => PredictionRecord) private _records;
    bytes32[] private _predictionIds;

    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
    event SubmitterUpdated(address indexed submitter, bool authorized);
    event PredictionRecorded(
        bytes32 indexed predictionId,
        address indexed wallet,
        string modelVersion,
        bytes32 metadataHash,
        uint64 recordedAt,
        address indexed submitter
    );

    error NotOwner();
    error NotAuthorized();
    error ZeroAddress();
    error EmptyModelVersion();
    error PredictionAlreadyExists(bytes32 predictionId);
    error PredictionNotFound(bytes32 predictionId);

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    modifier onlyAuthorized() {
        if (!authorizedSubmitters[msg.sender] && msg.sender != owner) {
            revert NotAuthorized();
        }
        _;
    }

    constructor(address initialSubmitter) {
        owner = msg.sender;
        emit OwnershipTransferred(address(0), msg.sender);
        if (initialSubmitter != address(0)) {
            authorizedSubmitters[initialSubmitter] = true;
            emit SubmitterUpdated(initialSubmitter, true);
        }
    }

    function transferOwnership(address newOwner) external onlyOwner {
        if (newOwner == address(0)) revert ZeroAddress();
        address previous = owner;
        owner = newOwner;
        emit OwnershipTransferred(previous, newOwner);
    }

    function setSubmitter(address submitter, bool authorized) external onlyOwner {
        if (submitter == address(0)) revert ZeroAddress();
        authorizedSubmitters[submitter] = authorized;
        emit SubmitterUpdated(submitter, authorized);
    }

    /**
     * @notice Record a reference to an off-chain AI prediction.
     * @param predictionId Unique identifier for the prediction.
     * @param wallet Subject wallet address (on-chain reference only).
     * @param modelVersion Off-chain model version string.
     * @param metadataHash keccak256 hash of prediction metadata JSON (off-chain).
     */
    function recordPrediction(
        bytes32 predictionId,
        address wallet,
        string calldata modelVersion,
        bytes32 metadataHash
    ) external onlyAuthorized {
        if (wallet == address(0)) revert ZeroAddress();
        if (bytes(modelVersion).length == 0) revert EmptyModelVersion();
        if (_records[predictionId].exists) revert PredictionAlreadyExists(predictionId);

        uint64 recordedAt = uint64(block.timestamp);
        _records[predictionId] = PredictionRecord({
            predictionId: predictionId,
            wallet: wallet,
            modelVersion: modelVersion,
            metadataHash: metadataHash,
            recordedAt: recordedAt,
            submitter: msg.sender,
            exists: true
        });
        _predictionIds.push(predictionId);

        emit PredictionRecorded(
            predictionId,
            wallet,
            modelVersion,
            metadataHash,
            recordedAt,
            msg.sender
        );
    }

    function getPrediction(bytes32 predictionId) external view returns (PredictionRecord memory) {
        PredictionRecord memory record = _records[predictionId];
        if (!record.exists) revert PredictionNotFound(predictionId);
        return record;
    }

    function predictionCount() external view returns (uint256) {
        return _predictionIds.length;
    }

    function predictionIdAt(uint256 index) external view returns (bytes32) {
        return _predictionIds[index];
    }
}
