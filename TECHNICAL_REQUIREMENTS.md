# Hafrikplay × A&R Listening Room Integration
## Technical Integration Requirements & Specifications

This document outlines the technical requirements, parameters, and policies for the integration between **Hafrikplay** and the **A&R Listening Room Season Two** artist submission platform.

---

### 1. Server SSH Access Justification
To successfully integrate the dedicated music-upload landing page (`hafrikplay.com/ar-listening-room`) and the reviewer audio playback nodes (`hafrikplay.com/track/AR-XXXXXX`), secure server SSH access (username and password or SSH key) is required. This access is necessary for the following technical reasons:

* **Routing & Reverse Proxy Setup**: Configuring the web server (e.g., Nginx, Apache) to correctly map and route incoming traffic for the sub-paths `/ar-listening-room` and `/track/` to the application build directory.
* **Production Deployment**: Compiling and deploying the Vite-based frontend assets (HTML, CSS, JS) directly into the server's target web root.
* **Upload Permissions & Directory Configuration**: Creating secure upload directories on the filesystem with the correct read/write permissions (chmod/chown) so that audio files can be uploaded and retrieved securely.
* **Security & Environment Variables**: Setting up production environment variables, database connection strings, and security measures to prevent arbitrary file execution (ensuring uploaded files are treated purely as media assets and cannot be executed as scripts).
* **SSL & Domain Validation**: Ensuring the endpoints are correctly served over secure HTTPS (e.g., using Let's Encrypt / Certbot certificates) to protect user credentials and audio streams.

---

### 2. Integration Timeline
* **Delivery Window**: Within **48 hours** from the receipt of valid server SSH credentials, repository access, and any auxiliary API keys.
* **Milestones**:
  1. *Hours 0–12*: Server environment assessment and environment setup.
  2. *Hours 12–24*: Deployment of the landing page and database integration.
  3. *Hours 24–36*: Testing of drag-and-drop file uploads, metadata processing, and security verification.
  4. *Hours 36–48*: Final QA, cross-browser compatibility testing, and deployment to production.

---

### 3. Audio Upload Specifications
To optimize streaming performance and maintain high fidelity for the A&R evaluation panel, the following specifications apply to all uploads:

* **Supported Audio Formats**: `MP3` (`audio/mpeg`), `WAV` (`audio/wav`), and `M4A` (`audio/x-m4a`, `audio/m4a`).
* **Maximum File Size**: **50 MB** per track. This accommodates high-quality audio (such as 320kbps MP3s or standard WAV files) while protecting server storage and bandwidth.
* **Normal Processing Time**: Under **30 seconds** post-upload. Once transmission completes, the system validates the file format headers, securely writes the file to the CDN/storage nodes, and generates the unique shareable link immediately.

---

### 4. Reviewer Access Policy
* **Is sign-in required for reviewers?** **No.**
* **Rationale**: To minimize friction for A&R reviewers who evaluate hundreds of tracks daily, reviewers **can play tracks without creating an account or logging in**. 
* **Security Details**: Access is secured via unique, unguessable, and obfuscated track tokens (e.g., `https://hafrikplay.com/track/AR-81X29`). These links are only made available to authorized A&R evaluators and are not indexed by search engines.

---

### 5. Link Availability & Data Retention
* **Accessibility Duration**: Tracks and their generated shareable links remain active and accessible for **90 days** following the date of upload.
* **Data Expiry**: This 90-day window provides ample time for the A&R Listening Room Season Two selection and evaluation cycles to conclude. After this period, the audio files and associated temporary metadata will be permanently purged from the servers to reclaim storage space and protect the intellectual property of the submitting artists.
