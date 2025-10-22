(define-constant CONTRACT_OWNER tx-sender)
(define-constant ERR_NOT_AUTHORIZED (err u100))
(define-constant ERR_ART_ALREADY_REGISTERED (err u101))
(define-constant ERR_INVALID_HASH (err u102))
(define-constant ERR_NFT_MINT_FAILED (err u103))
(define-constant ERR_INVALID_TITLE (err u104))
(define-constant ERR_INVALID_DESCRIPTION (err u105))
(define-constant ERR_INVALID_CREATION_YEAR (err u106))
(define-constant ERR_INVALID_MEDIUM (err u107))
(define-constant ERR_INVALID_DIMENSIONS (err u108))
(define-constant ERR_ART_NOT_FOUND (err u109))
(define-constant ERR_NOT_OWNER (err u110))
(define-constant ERR_INVALID_METADATA (err u111))
(define-constant ERR_VERIFICATION_FAILED (err u112))
(define-constant ERR_ALREADY_VERIFIED (err u113))
(define-constant ERR_INVALID_ORACLE (err u114))
(define-constant ERR_MAX_ART_EXCEEDED (err u115))
(define-constant ERR_INVALID_UPDATE_PARAM (err u116))
(define-constant ERR_UPDATE_NOT_ALLOWED (err u117))
(define-constant ERR_INVALID_STATUS (err u118))
(define-constant ERR_INVALID_TIMESTAMP (err u119))
(define-constant ERR_ORACLE_NOT_SET (err u120))

(define-data-var next-art-id uint u0)
(define-data-var max-art uint u10000)
(define-data-var registration-fee uint u500)
(define-data-var oracle-contract (optional principal) none)
(define-data-var contract-status bool true)

(define-map ArtHashRegistry (buff 32) uint)
(define-map ArtMetadata uint {
  title: (string-ascii 100),
  description: (string-ascii 500),
  artist: principal,
  creation-year: uint,
  medium: (string-ascii 50),
  dimensions: (string-ascii 30),
  physical-hash: (buff 32),
  registration-timestamp: uint,
  verified: bool,
  owner: principal,
  status: (string-ascii 20)
})

(define-map ArtUpdates uint {
  update-title: (string-ascii 100),
  update-description: (string-ascii 500),
  update-timestamp: uint,
  updater: principal
})

(define-read-only (get-art-details (art-id uint))
  (map-get? ArtMetadata art-id)
)

(define-read-only (get-art-by-hash (hash (buff 32)))
  (map-get? ArtHashRegistry hash)
)

(define-read-only (get-art-updates (art-id uint))
  (map-get? ArtUpdates art-id)
)

(define-read-only (is-art-registered (hash (buff 32)))
  (is-some (map-get? ArtHashRegistry hash))
)

(define-read-only (get-next-art-id)
  (ok (var-get next-art-id))
)

(define-read-only (get-contract-status)
  (ok (var-get contract-status))
)

(define-private (validate-hash (hash (buff 32)))
  (if (> (len hash) u0)
    (ok true)
    ERR_INVALID_HASH)
)

(define-private (validate-title (title (string-ascii 100)))
  (if (and (> (len title) u0) (<= (len title) u100))
    (ok true)
    ERR_INVALID_TITLE)
)

(define-private (validate-description (desc (string-ascii 500)))
  (if (<= (len desc) u500)
    (ok true)
    ERR_INVALID_DESCRIPTION)
)

(define-private (validate-creation-year (year uint))
  (if (and (> year u0) (<= year u2100))
    (ok true)
    ERR_INVALID_CREATION_YEAR)
)

(define-private (validate-medium (medium (string-ascii 50)))
  (if (and (> (len medium) u0) (<= (len medium) u50))
    (ok true)
    ERR_INVALID_MEDIUM)
)

(define-private (validate-dimensions (dims (string-ascii 30)))
  (if (<= (len dims) u30)
    (ok true)
    ERR_INVALID_DIMENSIONS)
)

(define-private (validate-timestamp (ts uint))
  (if (>= ts block-height)
    (ok true)
    ERR_INVALID_TIMESTAMP)
)

(define-private (validate-oracle (p principal))
  (if (not (is-eq p contract-caller))
    (ok true)
    ERR_INVALID_ORACLE)
)

(define-private (validate-status (status (string-ascii 20)))
  (if (or (is-eq status "active") (is-eq status "inactive") (is-eq status "disputed"))
    (ok true)
    ERR_INVALID_STATUS)
)

(define-public (set-oracle-contract (contract-principal principal))
  (begin
    (asserts! (is-eq tx-sender CONTRACT_OWNER) ERR_NOT_AUTHORIZED)
    (try! (validate-oracle contract-principal))
    (asserts! (is-none (var-get oracle-contract)) ERR_ALREADY_VERIFIED)
    (var-set oracle-contract (some contract-principal))
    (ok true)
  )
)

(define-public (set-max-art (new-max uint))
  (begin
    (asserts! (is-eq tx-sender CONTRACT_OWNER) ERR_NOT_AUTHORIZED)
    (asserts! (> new-max u0) ERR_INVALID_UPDATE_PARAM)
    (var-set max-art new-max)
    (ok true)
  )
)

(define-public (set-registration-fee (new-fee uint))
  (begin
    (asserts! (is-eq tx-sender CONTRACT_OWNER) ERR_NOT_AUTHORIZED)
    (asserts! (>= new-fee u0) ERR_INVALID_UPDATE_PARAM)
    (var-set registration-fee new-fee)
    (ok true)
  )
)

(define-public (toggle-contract-status)
  (begin
    (asserts! (is-eq tx-sender CONTRACT_OWNER) ERR_NOT_AUTHORIZED)
    (var-set contract-status (not (var-get contract-status)))
    (ok (var-get contract-status))
  )
)

(define-public (register-art 
  (title (string-ascii 100))
  (description (string-ascii 500))
  (creation-year uint)
  (medium (string-ascii 50))
  (dimensions (string-ascii 30))
  (physical-hash (buff 32))
)
  (let (
    (art-id (var-get next-art-id))
    (sender tx-sender)
    (current-max (var-get max-art))
    (oracle (var-get oracle-contract))
  )
    (asserts! (var-get contract-status) ERR_INVALID_STATUS)
    (asserts! (< art-id current-max) ERR_MAX_ART_EXCEEDED)
    (try! (validate-hash physical-hash))
    (try! (validate-title title))
    (try! (validate-description description))
    (try! (validate-creation-year creation-year))
    (try! (validate-medium medium))
    (try! (validate-dimensions dimensions))
    (asserts! (is-none (map-get? ArtHashRegistry physical-hash)) ERR_ART_ALREADY_REGISTERED)
    (unwrap! oracle ERR_ORACLE_NOT_SET)
    (try! (stx-transfer? (var-get registration-fee) tx-sender CONTRACT_OWNER))
    (map-set ArtMetadata art-id {
      title: title,
      description: description,
      artist: sender,
      creation-year: creation-year,
      medium: medium,
      dimensions: dimensions,
      physical-hash: physical-hash,
      registration-timestamp: block-height,
      verified: false,
      owner: sender,
      status: "active"
    })
    (map-set ArtHashRegistry physical-hash art-id)
    (var-set next-art-id (+ art-id u1))
    (print { event: "art-registered", id: art-id })
    (ok art-id)
  )
)

(define-public (verify-art (art-id uint) (verification-hash (buff 32)))
  (let ((art (map-get? ArtMetadata art-id)))
    (match art
      details
      (begin
        (asserts! (is-eq contract-caller (unwrap! (var-get oracle-contract) ERR_ORACLE_NOT_SET)) ERR_NOT_AUTHORIZED)
        (asserts! (not (get verified details)) ERR_ALREADY_VERIFIED)
        (asserts! (is-eq (get physical-hash details) verification-hash) ERR_VERIFICATION_FAILED)
        (map-set ArtMetadata art-id (merge details { verified: true }))
        (print { event: "art-verified", id: art-id })
        (ok true)
      )
      ERR_ART_NOT_FOUND
    )
  )
)

(define-public (update-art-metadata (art-id uint) (new-title (string-ascii 100)) (new-description (string-ascii 500)))
  (let ((art (map-get? ArtMetadata art-id)))
    (match art
      details
      (begin
        (asserts! (is-eq tx-sender (get owner details)) ERR_NOT_OWNER)
        (try! (validate-title new-title))
        (try! (validate-description new-description))
        (map-set ArtMetadata art-id (merge details { title: new-title, description: new-description }))
        (map-set ArtUpdates art-id {
          update-title: new-title,
          update-description: new-description,
          update-timestamp: block-height,
          updater: tx-sender
        })
        (print { event: "art-updated", id: art-id })
        (ok true)
      )
      ERR_ART_NOT_FOUND
    )
  )
)

(define-public (transfer-art-ownership (art-id uint) (new-owner principal))
  (let ((art (map-get? ArtMetadata art-id)))
    (match art
      details
      (begin
        (asserts! (is-eq tx-sender (get owner details)) ERR_NOT_OWNER)
        (asserts! (get verified details) ERR_VERIFICATION_FAILED)
        (map-set ArtMetadata art-id (merge details { owner: new-owner }))
        (print { event: "art-transferred", id: art-id, new-owner: new-owner })
        (ok true)
      )
      ERR_ART_NOT_FOUND
    )
  )
)

(define-public (set-art-status (art-id uint) (new-status (string-ascii 20)))
  (let ((art (map-get? ArtMetadata art-id)))
    (match art
      details
      (begin
        (asserts! (is-eq tx-sender (get owner details)) ERR_NOT_OWNER)
        (try! (validate-status new-status))
        (map-set ArtMetadata art-id (merge details { status: new-status }))
        (print { event: "art-status-updated", id: art-id, status: new-status })
        (ok true)
      )
      ERR_ART_NOT_FOUND
    )
  )
)