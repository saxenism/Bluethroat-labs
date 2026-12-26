export const projects = {
  'tee-handbook': {
    name: 'TEE Security Handbook',
    kind: 'Security handbook',
    status: 'live' as const,
    url: 'https://tee-security-handbook.bluethroatlabs.com/',
    cta: 'Open book',
    tagline: 'Understand how trusted execution environments fail.',
    summary:
      'A free, public security handbook for teams building with trusted execution environments.',
    body: [
      'Explore how TEEs fail in practice, the assumptions behind attestation, and the engineering choices that shape the security of TEE-based Web3 systems. The handbook brings together practical research, failure modes, and guidance for developers and security researchers.',
      "It's written for TEE security engineers, not TEE cryptography researchers, and focuses on how TEEs fail in Web3.",
    ],
    why: "Every domain we study produces knowledge that shouldn't stay private. The TEE Security Handbook documents real failure modes, vulnerable patterns, and practical guidance for safely deploying TEE-heavy Web3 systems.",
    limit: null,
    features: [
      {
        title: 'Written for Web3',
        text: 'For protocols that depend on TEEs for critical functions, not a general TEE guide.',
      },
      {
        title: 'Practical, not academic',
        text: 'Focuses on the implementation mistakes that break real protocols, not hardware research.',
      },
      {
        title: 'Real failure modes',
        text: 'Covers incomplete attestation verification, trusting the parent instance, hardcoded keys, KMS misconfigurations and more.',
      },
      {
        title: 'A layered blueprint',
        text: 'A layered design for secure architectures: TEE, attestation, constant-time crypto, MPC, ZK and governance.',
      },
    ],
    how: [
      'Start with what TEEs are and how Web3 uses them.',
      'See how TEE attacks are categorised and how teams get rekt.',
      'Apply the layers of security for protocols building with TEEs.',
    ],
    faq: [
      {
        q: 'Who is the handbook for?',
        a: "Web3 protocols that depend on TEEs for critical functions. It's written for TEE security engineers, not TEE cryptography researchers.",
        derived: true,
      },
      {
        q: 'Does it cover hardware attacks?',
        a: 'Not in depth. It focuses on the software, architecture and usage errors that break real protocols, and links to recent hardware papers worth reading.',
        derived: true,
      },
      {
        q: 'Is it security advice?',
        a: 'No. Nothing in it constitutes legal, security, financial, or operational advice. Architecture and security decisions stay with the reader.',
        derived: true,
      },
    ],
    links: [
      {
        label: 'Source on GitHub',
        url: 'https://github.com/BluethroatLabs/the-tee-security-handbook',
      },
    ],
  },
  grimoire: {
    name: 'Grimoire',
    kind: 'Cloud agents',
    status: 'access' as const,
    url: 'https://grimoire.bluethroatlabs.com/',
    cta: 'Request access',
    tagline: 'Summon cloud agents from your team chat.',
    summary:
      'Ask an agent to do a job in Telegram. It works in the cloud with your permissions and replies in the same conversation.',
    body: [
      'A developer and a finance lead can ask Grimoire for help in the same group. Each task can use only the accounts available to the person who started it.',
      'For recurring work, create a daemon. Give it a role, a schedule or event to watch, a daily budget and an expiry date.',
    ],
    why: 'Your team shares a chat. Should everyone in it have the same access to your repositories, deployments and treasury?',
    limit:
      'An agent can make mistakes within its permissions. Review proposed changes and check the exact action before approving it.',
    features: [
      {
        title: 'Personal permissions',
        text: 'Connect your accounts and grant a daemon only the access it needs. It loses that access when you do.',
      },
      {
        title: 'Isolated work',
        text: 'Coding tasks run in their own cloud sandbox. Credentials stay outside the agent and its workspace.',
      },
      {
        title: 'Approval in Telegram',
        text: 'Review a production deployment or Safe proposal in a direct message. A changed request needs fresh approval.',
      },
      {
        title: 'A shared chronicle',
        text: 'Keep decisions, incidents and releases in a team log that agents can consult on later tasks.',
      },
    ],
    how: [
      'Mention Grimoire in the thread about a flaky test and ask for a fix.',
      'The agent reads the conversation and works on the code in a cloud sandbox.',
      'It replies in the thread with a pull request for your team to review.',
    ],
    faq: [
      {
        q: 'Can I ask privately?',
        a: 'Yes. You can start a task in a group or message Grimoire directly.',
        derived: true,
      },
      {
        q: 'Who can create a daemon?',
        a: 'Members can propose a daemon. An administrator approves it before it starts running.',
        derived: true,
      },
      {
        q: 'Does the agent receive my keys?',
        a: 'A separate service supplies credentials to permitted requests. The keys stay outside the sandbox.',
        derived: true,
      },
    ],
    links: [],
  },
  bluetriage: {
    name: 'BlueTriage',
    kind: 'Triage-as-a-Service',
    status: 'access' as const,
    url: 'https://bluetriage.bluethroatlabs.com/',
    cta: 'Request access',
    tagline: 'Find out which bug reports hold up.',
    summary:
      'Check whether a reported bug reproduces, falls within scope and warrants the claimed severity.',
    body: [
      'Protocol teams can run reports from email, bounty platforms or Telegram through BlueTriage. If a report lacks evidence, the review identifies what to request from the researcher.',
      'Researchers can privately check their own findings before submitting them. A report goes to a program only when the researcher sends it.',
    ],
    why: 'Which reports deserve an engineer’s time? Checking a claim can take hours, even when the report is missing the evidence needed to reproduce it.',
    limit:
      'Your team decides what to fix, when to fix it and what reward to pay.',
    features: [
      {
        title: 'Reproduction',
        text: 'Check whether following the reported steps produces the claimed result.',
      },
      {
        title: 'Scope',
        text: 'Identify findings that fall outside the program’s stated boundaries.',
      },
      {
        title: 'Impact',
        text: 'Compare the severity claim with what the evidence actually demonstrates.',
      },
      {
        title: 'Missing evidence',
        text: 'Find out whether to ask for a proof of concept, an intermediate step or a clearer explanation of impact.',
      },
    ],
    how: [
      'Run a report you received or a draft you plan to submit through BlueTriage.',
      'Review the reproduction, scope and impact checks.',
      'Send supported findings to engineering or use the feedback to strengthen the report.',
    ],
    faq: [
      {
        q: 'Can researchers use BlueTriage?',
        a: 'Yes. A private pre-check lets you see what a reviewer might question before you submit.',
        derived: true,
      },
      {
        q: 'Can a reproducible bug have a lower severity?',
        a: 'Yes. A working demonstration may prove a bug without showing the loss or other impact claimed in the report.',
        derived: true,
      },
      {
        q: 'Who decides on a bounty?',
        a: 'The program makes its own decisions about acceptance and payment.',
        derived: true,
      },
    ],
    links: [],
  },
  blueskills: {
    name: 'BlueSkills',
    kind: 'Agent-skill scanner',
    status: 'live' as const,
    url: 'https://blueskills.bluethroatlabs.com/',
    cta: 'Open BlueSkills',
    tagline: 'Inspect an agent skill before granting access.',
    summary:
      'Assess an AI agent skill before giving it access to your environment.',
    body: [
      'Inspect a skill for suspicious instructions and risky behavior before installing it. Use the assessment to understand identified risks and what remains uncertain.',
      'Paste a SKILL.md, point it at a public GitHub or GitLab repository, or upload a ZIP. You get a verdict, a risk score out of 100, and the evidence behind each finding. The skill never runs on your machine.',
    ],
    why: "A viral post on X recommending SKILL.md caught your eye. There's so much text and scripts you're not sure how it works. What if it hides a prompt injection or a drainer?",
    limit:
      'An assessment does not guarantee that a skill is safe in every environment.',
    features: [
      {
        title: 'The whole package',
        text: 'Each SKILL.md, nearby scripts and config, plus files no skill folder claims.',
      },
      {
        title: 'Evidence for every finding',
        text: 'Findings name the file, line and evidence, and why the behavior may be dangerous.',
      },
      {
        title: 'Layered analysis',
        text: 'Instructions, bundled code, manifests, hooks, dependencies and obfuscation, plus model-assisted review.',
      },
      {
        title: 'Web, Telegram or CLI',
        text: 'Scan on the website, through the Telegram bot, or with the bluethroat CLI.',
      },
    ],
    how: [
      'Paste a SKILL.md, enter a public repo URL, or upload a ZIP.',
      'Complete the human check and submit.',
      'Read the verdict, findings, quoted evidence and coverage.',
      'Install only the exact revision you scanned.',
    ],
    faq: [
      {
        q: 'What is BlueSkills?',
        a: 'A security scanner for AI agent skills. It examines SKILL.md and, when you submit a repository or ZIP, the surrounding scripts, manifests, hooks, dependencies, configuration, and other package files.',
        derived: false,
      },
      {
        q: 'Is BlueSkills free?',
        a: 'Yes. BlueSkills is a free public tool from Bluethroat Labs. The web scanner and the Telegram bot accept pasted SKILL.md files, public GitHub and GitLab repository URLs, and ZIP packages. Fair-use limits are enforced by the service.',
        derived: false,
      },
      {
        q: 'Does CLEAN mean a skill is safe?',
        a: 'No. CLEAN means BlueSkills found no sufficiently suspicious behavior in the material and analysis it covered. It does not prove that the skill is safe, that every execution path was reached, or that a later version will behave the same way.',
        derived: false,
      },
      {
        q: 'What do CLEAN, SUSPICIOUS, and MALICIOUS mean?',
        a: 'CLEAN means no sufficiently suspicious behavior was found in what the scan covered. SUSPICIOUS means warning signs that require manual review. MALICIOUS means the evidence indicates harmful behavior, and BlueSkills recommends against installing or running the skill. An incomplete or failed scan is not CLEAN.',
        derived: false,
      },
      {
        q: 'Can I scan a private repository?',
        a: 'No. Private repositories are not fetched. Public GitHub and GitLab URLs only. Do not upload secrets, credentials, customer code, or other material you are not authorized to share.',
        derived: false,
      },
      {
        q: 'Why is BlueSkills not open source?',
        a: 'Its exact detection rules, thresholds, and normalization details stay private, because publishing the complete checklist would help an attacker tune malicious material against known checks. The public repository covers the architecture and takes reports of missed detections.',
        derived: false,
      },
    ],
    links: [
      {
        label: 'Public repo on GitHub',
        url: 'https://github.com/BluethroatLabs/blueskills-public',
      },
      { label: 'Telegram bot', url: 'https://t.me/BluethroatLabsBot' },
      {
        label: 'Methodology',
        url: 'https://blueskills.bluethroatlabs.com/methodology',
      },
      {
        label: 'For agents (CLI)',
        url: 'https://blueskills.bluethroatlabs.com/for-agents',
      },
      {
        label: 'bluethroat CLI on PyPI',
        url: 'https://pypi.org/project/bluethroat/',
      },
      {
        label: 'Building BlueSkills (Reveries)',
        url: 'https://bluethroatlabs.com/reveries/blueskills-skills-scanner',
      },
    ],
  },
  bluemask: {
    name: 'BlueMask',
    kind: 'Local image redaction',
    status: 'live' as const,
    url: 'https://bluemask.bluethroatlabs.com/',
    cta: 'Open BlueMask',
    tagline: 'Redact sensitive image content before sharing.',
    summary: 'Redact sensitive parts of an image before sharing it.',
    body: [
      'Use secure masking to replace covered pixels in the exported image. Cosmetic blur is available for appearance. An offline workflow lets you disconnect before importing a sensitive image.',
      'It runs in your browser and does not upload the image. Secure masking replaces the covered pixels with one fixed, opaque color, and the export is a new flattened PNG.',
    ],
    why: "How do you hide something from a photo in a unrecoverable way? Are you sure that a service or an app you're using doesn't save the original content to its servers?",
    limit:
      'Cosmetic blur is not secure redaction. Uncovered content and mask geometry remain visible.',
    features: [
      {
        title: 'No uploads',
        text: 'The image is read, edited and exported in your browser. No analytics, account or remote AI call.',
      },
      {
        title: 'Secure masking',
        text: "Covered pixels become one fixed, opaque color that doesn't depend on the hidden image.",
      },
      {
        title: 'Offline edition',
        text: 'The whole editor in one HTML file, so you can mask with your device disconnected.',
      },
      {
        title: 'Clean export',
        text: 'A new flattened PNG without the original filename, camera details, GPS metadata or color profile.',
      },
    ],
    how: [
      'Choose a PNG, JPEG or WebP image.',
      'Draw over each detail you want to hide, edges included.',
      'Check coverage at 100%.',
      'Download the flattened PNG.',
    ],
    faq: [
      {
        q: "Why isn't ordinary blur enough?",
        a: 'Blur mixes neighboring pixels together. A name can look unreadable while still leaving shapes and measurements that software can use to reconstruct or rank possible originals.',
        derived: false,
      },
      {
        q: 'Does my image leave my device?',
        a: 'BlueMask reads, edits, and exports images in the browser. The editor has no image upload, analytics, telemetry, account, cookie, or remote AI call. Opening the hosted website still connects your browser to the BlueMask host, which can see ordinary connection data.',
        derived: false,
      },
      {
        q: 'Why does Paranoia Mode exist?',
        a: "It gives you a workflow in which the editor can be used while the device is disconnected. A webpage cannot disable the device's network connection for you.",
        derived: false,
      },
      {
        q: 'Does working offline prove BlueMask is trustworthy?',
        a: 'Working offline demonstrates that image editing does not require a server. It does not prove that the code, browser, extensions, operating system, or device is trustworthy.',
        derived: false,
      },
      {
        q: 'What happens to filenames and metadata?',
        a: 'BlueMask creates a new PNG named bluemask.png. It does not copy the original filename, camera details, GPS metadata, or color profile. The file you opened is left unchanged.',
        derived: false,
      },
      {
        q: 'Can someone still identify what I hid?',
        a: "Yes, from context. A mask's width can suggest the length of a name. Nearby text, reflections, timestamps, logos, repeated details, and differently masked copies can reveal information.",
        derived: false,
      },
    ],
    links: [
      {
        label: 'Source on GitHub',
        url: 'https://github.com/BluethroatLabs/bluemask',
      },
      {
        label: 'Offline edition (HTML download)',
        url: 'https://bluemask.bluethroatlabs.com/BlueMask.html',
      },
      {
        label: 'Recovery tests',
        url: 'https://bluemask.bluethroatlabs.com/tests',
      },
      {
        label: 'Redaction guide',
        url: 'https://bluemask.bluethroatlabs.com/guides/redact-sensitive-information-from-screenshots',
      },
      {
        label: 'bluethroat CLI on PyPI',
        url: 'https://pypi.org/project/bluethroat/',
      },
    ],
  },
  bluepaper: {
    name: 'BluePaper',
    kind: 'Document sanitizer',
    status: 'live' as const,
    url: 'https://bluepaper.bluethroatlabs.com/',
    cta: 'Open BluePaper',
    tagline: 'View untrusted PDFs through isolated rendering.',
    summary: 'Untrusted document in, safe PDF out.',
    body: [
      'Upload a PDF, Office file, e-book or image, and get back a PDF rebuilt from pixels, plus a report of raw byte indicators found in the original.',
      "The original is opened only inside a disposable, network-isolated sandbox. Scripts, macros, embedded files and parser exploits don't survive, because pixels can't carry them.",
    ],
    why: 'Documents you open is a huge attack vector. You must not trust anything coming from strangers. We found a way to securely open such files.',
    limit:
      "Rendering isolation does not establish that a document's content, links, or sender can be trusted.",
    features: [
      {
        title: 'Rebuilt from pixels',
        text: 'Every page is rendered to pixels, and a new PDF is built from those pixels on the trusted side.',
      },
      {
        title: 'One sandbox per document',
        text: 'A fresh, network-isolated microVM opens the original and is deleted after.',
      },
      {
        title: 'Byte-indicator report',
        text: "A parser-free scan lists raw indicators such as /JavaScript or vbaProject.bin. It's context, not a verdict.",
      },
      {
        title: 'Many formats',
        text: 'PDF, Office, OpenDocument, EPUB, HWP and images, typically up to 32 MiB.',
      },
    ],
    how: [
      'Drop an untrusted document and queue the conversion.',
      'A disposable sandbox renders each page to pixels, then is deleted.',
      'A trusted worker rebuilds a new PDF from the pixels.',
      'Review the report and download the safe PDF.',
    ],
    faq: [
      {
        q: 'What does BluePaper do?',
        a: 'BluePaper turns an untrusted document into a safe PDF. It opens the original only inside a disposable, network-isolated sandbox, renders every page to pixels, and rebuilds a new PDF from those pixels on the trusted side.',
        derived: false,
      },
      {
        q: 'What is removed from the safe PDF?',
        a: 'Anything that is not visible on the rendered page: JavaScript, macros, embedded files, attachments, form fields, clickable links, and most metadata. What you can see stays, including a suspicious link or QR code printed on the page.',
        derived: false,
      },
      {
        q: 'Does zero regexp hits mean the file is clean?',
        a: 'No. The report lists raw byte indicators in the original file. Compression and encodings can hide them, and a hit does not prove an active construct was present. Safety comes from the pixel rebuild, not from the report.',
        derived: false,
      },
      {
        q: 'What happens to my file after conversion?',
        a: "The original, safe PDF, and report are stored in the operator's Azure storage. Delete removes the safe PDF, the report, and the job record. The original is stored under its SHA-256 hash, and Delete does not currently remove it.",
        derived: false,
      },
      {
        q: 'Is BluePaper free and open source?',
        a: 'The web console is free to use after a human check. BluePaper is AGPL-3.0 software, a network-service fork of Dangerzone, and its corresponding source is on GitHub.',
        derived: false,
      },
      {
        q: 'How is BluePaper different from Dangerzone?',
        a: "Dangerzone converts documents on your own computer inside a local container. BluePaper keeps Dangerzone's converters but runs them as a web service and REST API, with each conversion in a disposable cloud microVM. The trade-off: with BluePaper your file leaves your machine.",
        derived: false,
      },
    ],
    links: [
      {
        label: 'Source on GitHub',
        url: 'https://github.com/BluethroatLabs/BluePaper',
      },
      {
        label: 'How it works',
        url: 'https://bluepaper.bluethroatlabs.com/how-it-works',
      },
      {
        label: 'All questions',
        url: 'https://bluepaper.bluethroatlabs.com/about#faq',
      },
      {
        label: 'For agents (CLI)',
        url: 'https://bluepaper.bluethroatlabs.com/for-agents',
      },
      { label: 'API docs', url: 'https://bluepaper.bluethroatlabs.com/docs' },
    ],
  },
  blueexif: {
    name: 'BlueExif',
    kind: 'Local metadata editor',
    status: 'live' as const,
    url: 'https://blueexif.bluethroatlabs.com/',
    cta: 'Open BlueExif',
    tagline: 'View and edit metadata locally in supported files.',
    summary: 'View and edit metadata locally in supported file formats.',
    body: [
      'BlueExif is a local metadata viewer and editor for supported photos, audio, video, and documents. Inspect, edit, or remove metadata without uploading your files.',
      "Nothing is re-encoded. BlueExif rebuilds the file's metadata containers and copies pixels, audio and video byte-for-byte.",
    ],
    why: "Posting images or sending files? Hidden metadata can reveal a lot about you. That's why we built an offline metadata eraser.",
    limit:
      'Metadata viewing, editing, and removal vary by file format. Camera RAW files are read-only.',
    features: [
      {
        title: 'Nothing uploaded',
        text: "Files are read and rewritten in your browser. The page's security policy blocks connections to other servers.",
      },
      {
        title: 'Privacy summary',
        text: 'See what each file reveals: location, people, device, dates, software and hidden content.',
      },
      {
        title: 'No re-encoding',
        text: 'Metadata containers are rebuilt. Pixels, audio and video are copied byte-for-byte.',
      },
      {
        title: '105 file types',
        text: 'Photos, audio, video and documents, from JPEG and HEIC to MP3, MKV, PDF and Office files.',
      },
    ],
    how: [
      'Drop files or folders, or paste an image. Nothing is uploaded.',
      'Review what each file reveals: location, people, devices, dates.',
      'Edit or strip fields, then download the clean copy.',
    ],
    faq: [
      {
        q: 'Does BlueExif upload my files?',
        a: "No. Files are read and rewritten by a metadata engine running in your browser, and the page's security policy blocks connections to other servers.",
        derived: true,
      },
      {
        q: 'Does old metadata really go away?',
        a: "Yes. Writers rebuild files instead of appending, so earlier revisions, such as incremental PDF updates, don't linger. After saving, BlueExif re-reads the new file and shows exactly what remains.",
        derived: true,
      },
      {
        q: 'Can I use it offline?',
        a: 'Yes. The offline edition puts the app, the metadata engine and the PDF viewer in one HTML file. Disconnect before opening your files, and close it before reconnecting.',
        derived: true,
      },
    ],
    links: [
      {
        label: 'Source on GitHub',
        url: 'https://github.com/BluethroatLabs/BlueExif',
      },
      {
        label: 'Offline edition (HTML download)',
        url: 'https://blueexif.bluethroatlabs.com/blueexif.html',
      },
      {
        label: 'bluethroat CLI on PyPI',
        url: 'https://pypi.org/project/bluethroat/',
      },
    ],
  },
  bluegate: {
    name: 'BlueGate',
    kind: 'Repository assessment',
    status: 'soon' as const,
    url: null,
    cta: 'Coming soon',
    tagline: 'Assess unfamiliar code before running it.',
    summary: 'Assess an unfamiliar GitHub repository before running its code.',
    body: [
      'BlueGate is being developed to help people inspect unfamiliar repositories for suspicious behavior and understand the risks of running them.',
    ],
    why: 'Fake interviews became common. What if the interviewer asks you to clone the repo? Are you safe?',
    limit: 'An assessment is not a guarantee that code is safe.',
    features: [
      {
        title: 'Scan before you clone',
        text: 'The bluethroat CLI lists bluegate scan for a repository at a pinned commit. It does not run git.',
      },
      {
        title: 'Pinned clone command',
        text: 'The text report ends with a clone command pinned to the scanned commit.',
      },
      {
        title: 'Agent report',
        text: '--agent prints a fenced report for agents; --json prints the scan document.',
      },
    ],
    how: [],
    faq: [],
    links: [
      {
        label: 'bluethroat CLI on GitHub',
        url: 'https://github.com/BluethroatLabs/bluethroat-cli',
      },
      {
        label: 'bluethroat CLI on PyPI',
        url: 'https://pypi.org/project/bluethroat/',
      },
    ],
  },
}
export type ProjectId = keyof typeof projects
export type Project = (typeof projects)[ProjectId]
export const projectIds = Object.keys(projects) as ProjectId[]
export const emblem = (id: ProjectId) => `/tools-and-research/world/${id}.webp`

export const statusLabels: Record<Project['status'], string> = {
  live: 'Live',
  soon: 'Coming soon',
  access: 'Request access',
}
