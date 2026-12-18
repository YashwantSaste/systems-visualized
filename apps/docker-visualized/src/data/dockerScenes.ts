import type { DiagramNode } from "@systems-visualized/visualizer-core";
import type { DockerScene } from "../types";

/** Shared layout for the architecture and `docker run` diagrams. */
const ARCH_NODES: readonly DiagramNode[] = [
  { id: "cli", label: "docker CLI", sub: "client", x: 20, y: 140 },
  { id: "daemon", label: "dockerd", sub: "Docker daemon", x: 190, y: 140 },
  { id: "containerd", label: "containerd", sub: "runtime manager", x: 360, y: 140 },
  { id: "runc", label: "runc", sub: "low-level runtime", x: 530, y: 140 },
  { id: "registry", label: "Registry", sub: "e.g. Docker Hub", x: 190, y: 20 },
  { id: "images", label: "Local images", sub: "layers on disk", x: 190, y: 260 },
  { id: "container", label: "Container", sub: "isolated process", x: 530, y: 260 },
];

const ARCH_EDGES = [
  { from: "cli", to: "daemon" },
  { from: "daemon", to: "containerd" },
  { from: "containerd", to: "runc" },
  { from: "daemon", to: "registry" },
  { from: "daemon", to: "images" },
  { from: "runc", to: "container" },
] as const;

const LAYER_IDS = [1, 2, 3, 4, 5] as const;

/** Hide every cache-hit or rebuilt marker that is not in the given lists. */
function layerMarkers(cached: readonly number[], rebuilt: readonly number[]) {
  return [
    ...LAYER_IDS.filter((i) => !cached.includes(i)).map((i) => `c${i}`),
    ...LAYER_IDS.filter((i) => !rebuilt.includes(i)).map((i) => `b${i}`),
  ];
}

const LAYER_LABELS = [
  ["FROM node:20", "base image layer"],
  ["COPY package.json .", "dependency manifest"],
  ["RUN npm install", "installs dependencies"],
  ["COPY . .", "your source code"],
  ["RUN npm run build", "compiles the app"],
] as const;

const LAYER_NODES: readonly DiagramNode[] = LAYER_IDS.flatMap((i) => {
  const [label, sub] = LAYER_LABELS[i - 1] ?? ["", ""];
  const y = 20 + (i - 1) * 64;
  return [
    { id: `l${i}`, label, sub, x: 40, y, w: 280 },
    { id: `c${i}`, label: "cache hit", x: 380, y: y + 2, w: 120, h: 44 },
    { id: `b${i}`, label: "rebuilt", x: 380, y: y + 2, w: 120, h: 44 },
  ];
});

const LAYER_EDGES = [
  { from: "l1", to: "l2" },
  { from: "l2", to: "l3" },
  { from: "l3", to: "l4" },
  { from: "l4", to: "l5" },
] as const;

export const DOCKER_SCENES: readonly DockerScene[] = [
  {
    id: "container-vs-vm",
    name: "Containers vs VMs",
    type: "Concept",
    tagline: "A container shares the host kernel; a virtual machine brings its own.",
    description:
      "A virtual machine runs a full guest operating system on top of a hypervisor. A container is an ordinary process on the host that the kernel isolates with namespaces and limits with cgroups. It packages the app with its libraries and dependencies, but not a kernel, so it starts quickly and uses little memory.",
    howItWorks: [
      "A hypervisor splits the hardware into virtual machines, each with its own kernel.",
      "A container engine asks the host kernel to give each container its own view of processes, network and filesystem (namespaces).",
      "The kernel caps CPU and memory per container (cgroups).",
      "Both approaches package an app so it runs the same way across environments.",
    ],
    strengths: [
      "Containers start in about a second and have little overhead.",
      "Many more containers than VMs fit on one machine.",
      "The image is the same on a laptop, in CI and in production.",
    ],
    weaknesses: [
      "Containers share one kernel, so isolation is weaker than a VM.",
      "A Linux container needs a Linux kernel (Docker Desktop runs a small VM on macOS and Windows).",
      "You cannot run a different operating system kernel in a container.",
    ],
    whenToUse:
      "Use containers to package and run services consistently. Use VMs when you need strong isolation or a different kernel.",
    tuningNotes:
      "Press Play, or step through. The first step shows the VM stack, the second the container stack, the third what differs.",
    complexity: "Start-up: seconds for containers, often a minute or more for VMs.",
    diagram: {
      width: 740,
      height: 330,
      nodes: [
        { id: "vm", label: "Virtual machine", x: 20, y: 10, w: 330, h: 310, group: true },
        { id: "ct", label: "Container", x: 390, y: 10, w: 330, h: 310, group: true },
        { id: "vm-hw", label: "Hardware", x: 45, y: 255, w: 280, h: 48 },
        { id: "vm-hyp", label: "Hypervisor", x: 45, y: 195, w: 280, h: 48 },
        { id: "vm-guest", label: "Guest OS", sub: "full kernel per VM", x: 45, y: 135, w: 280, h: 48 },
        { id: "vm-app", label: "App + libraries", x: 45, y: 75, w: 280, h: 48 },
        { id: "ct-hw", label: "Hardware", x: 415, y: 255, w: 280, h: 48 },
        { id: "ct-host", label: "Host OS", sub: "one shared kernel", x: 415, y: 195, w: 280, h: 48 },
        { id: "ct-engine", label: "Container engine", sub: "namespaces + cgroups", x: 415, y: 135, w: 280, h: 48 },
        { id: "ct-app", label: "App + libraries", x: 415, y: 75, w: 280, h: 48 },
      ],
      steps: [
        {
          title: "A virtual machine stack",
          text: "A hypervisor sits on the hardware. Every VM runs a complete guest OS with its own kernel, and the app runs on top of that.",
          active: ["vm-hw", "vm-hyp", "vm-guest", "vm-app"],
          hidden: ["ct", "ct-hw", "ct-host", "ct-engine", "ct-app"],
        },
        {
          title: "A container stack",
          text: "There is no guest OS. The container engine uses the host kernel to isolate each container, so the app and its libraries are all that gets packaged.",
          active: ["ct-hw", "ct-host", "ct-engine", "ct-app"],
          hidden: ["vm", "vm-hw", "vm-hyp", "vm-guest", "vm-app"],
        },
        {
          title: "Where they differ",
          text: "The guest OS is the extra layer: it costs memory and start-up time, and it is also what gives VMs their stronger isolation. Containers drop it and share the host kernel.",
          active: ["vm-guest", "ct-host"],
        },
      ],
    },
  },
  {
    id: "docker-architecture",
    name: "Docker architecture",
    type: "Components",
    tagline: "The CLI talks to a daemon, which hands containers to containerd and runc.",
    description:
      "Docker is a client-server system. The docker command is a thin client. The daemon (dockerd) does the work of managing images, networks and volumes, and delegates running containers to containerd, which uses runc to create the isolated process.",
    howItWorks: [
      "The docker CLI sends API requests to dockerd over a Unix socket or the network.",
      "dockerd manages images, networks and volumes, and pulls images from a registry.",
      "containerd supervises container lifecycles and image storage on behalf of dockerd.",
      "runc sets up namespaces and cgroups and starts the container process.",
    ],
    strengths: [
      "Clear separation: the client, the daemon and the runtimes can change independently.",
      "The same API serves the CLI, Docker Desktop and other tools.",
      "containerd and runc are reused by other platforms, including Kubernetes.",
    ],
    weaknesses: [
      "The daemon is a single, long-running component that runs with high privileges.",
      "Access to the Docker socket is effectively root access to the host.",
      "More moving parts to debug than a single binary.",
    ],
    whenToUse:
      "Know this layout when debugging 'cannot connect to the Docker daemon', socket permissions, or when moving from Docker to Kubernetes, where containerd is used directly.",
    tuningNotes:
      "Step through the components from left to right. The arrows show who calls whom.",
    complexity: "Every docker command costs one API call to the daemon.",
    diagram: {
      width: 700,
      height: 340,
      nodes: ARCH_NODES,
      edges: ARCH_EDGES,
      steps: [
        {
          title: "The Docker CLI",
          text: "You type docker run or docker build. The CLI holds no state; it turns the command into an API request.",
          active: ["cli"],
          hidden: ["container"],
        },
        {
          title: "The daemon, dockerd",
          text: "The daemon receives the request and does the management work: images, networks, volumes and container configuration.",
          active: ["daemon"],
          flow: ["cli", "daemon"],
          hidden: ["container"],
        },
        {
          title: "Registry and local images",
          text: "When an image is not stored locally, the daemon pulls it from a registry such as Docker Hub and keeps its layers on disk.",
          active: ["registry", "images"],
          hidden: ["container"],
        },
        {
          title: "containerd",
          text: "The daemon delegates running containers to containerd, which manages their lifecycle.",
          active: ["containerd"],
          flow: ["daemon", "containerd"],
          hidden: ["container"],
        },
        {
          title: "runc",
          text: "runc is the low-level runtime. It asks the kernel for namespaces and cgroups and starts the container process.",
          active: ["runc"],
          flow: ["containerd", "runc"],
          hidden: ["container"],
        },
        {
          title: "The container",
          text: "The result is a normal process on the host, isolated from the rest by the kernel.",
          active: ["container"],
          flow: ["runc", "container"],
        },
      ],
    },
  },
  {
    id: "docker-run",
    name: "What docker run does",
    type: "Flow",
    tagline: "From one command to a running container, step by step.",
    description:
      "docker run nginx looks like one action, but it is several. The client sends a request, the daemon looks for the image, pulls it if it is missing, then creates and starts a container through containerd and runc.",
    howItWorks: [
      "The CLI sends a create-and-start request to the daemon.",
      "The daemon checks whether the image is in the local store.",
      "If it is missing, the daemon pulls its layers from the registry.",
      "The daemon asks containerd to create the container, and containerd uses runc to start it.",
    ],
    strengths: [
      "One command hides pulling, creating and starting.",
      "A second run of the same image skips the pull, so it starts faster.",
      "The same flow works for any image from any registry.",
    ],
    weaknesses: [
      "A first run is slow on a large image because every layer is downloaded.",
      "A tag like latest can move, so the same command can run different code.",
      "Pull failures (rate limits, auth) show up as run failures.",
    ],
    whenToUse:
      "Use this when you want to know why a first docker run is slow, or where a failure happened: client, daemon, registry or runtime.",
    tuningNotes:
      "Step through to follow one request. The highlighted arrow is the call made in that step.",
    complexity: "Time is dominated by the image pull, and the pull is skipped when the image is cached.",
    diagram: {
      width: 700,
      height: 340,
      nodes: ARCH_NODES,
      edges: ARCH_EDGES,
      steps: [
        {
          title: "docker run nginx",
          text: "The CLI sends the request to the daemon: create a container from the nginx image and start it.",
          active: ["cli", "daemon"],
          flow: ["cli", "daemon"],
          hidden: ["container"],
        },
        {
          title: "Look for the image locally",
          text: "The daemon checks the local image store. In this example nginx is not there yet.",
          active: ["daemon", "images"],
          flow: ["daemon", "images"],
          hidden: ["container"],
        },
        {
          title: "Pull from the registry",
          text: "The daemon asks the registry for the image and downloads its layers. Layers already on disk are skipped.",
          active: ["daemon", "registry"],
          flow: ["daemon", "registry"],
          hidden: ["container"],
        },
        {
          title: "Store the layers",
          text: "The downloaded layers are saved in the local image store. The next docker run for this image will skip steps 2 and 3.",
          active: ["images"],
          flow: ["registry", "images"],
          hidden: ["container"],
        },
        {
          title: "Create the container",
          text: "The daemon hands the image and configuration to containerd, which prepares the container's filesystem.",
          active: ["containerd"],
          flow: ["daemon", "containerd"],
          hidden: ["container"],
        },
        {
          title: "Start it with runc",
          text: "containerd calls runc, which sets up namespaces and cgroups and starts the process.",
          active: ["runc"],
          flow: ["containerd", "runc"],
          hidden: ["container"],
        },
        {
          title: "Running",
          text: "nginx is now an isolated process on the host. The CLI streams its output, or returns immediately with -d.",
          active: ["container"],
          flow: ["runc", "container"],
        },
      ],
    },
  },
  {
    id: "image-layers",
    name: "Image layers and cache",
    type: "Concept",
    tagline: "Each Dockerfile instruction is a layer; a change rebuilds everything below it.",
    description:
      "A Docker image is a stack of read-only layers. Most instructions in a Dockerfile (FROM, COPY, RUN) add a layer. During a build, Docker reuses a cached layer when its instruction and inputs are unchanged. Once one layer changes, every layer after it is rebuilt.",
    howItWorks: [
      "Docker walks the Dockerfile from top to bottom.",
      "For each instruction it checks whether a cached layer exists for the same instruction and inputs.",
      "On a hit the layer is reused. On a miss that layer is built.",
      "After the first miss, all later layers are rebuilt too, because they sit on a different parent.",
    ],
    strengths: [
      "Rebuilds with small changes are fast.",
      "Layers are shared between images, which saves disk space and download time.",
      "Pulls only fetch the layers you do not already have.",
    ],
    weaknesses: [
      "Instruction order decides cache efficiency; a bad order rebuilds too much.",
      "Files deleted in a later layer still take space in the earlier one.",
      "Stale cache can hide changes, for example a cached apt-get update.",
    ],
    whenToUse:
      "Order instructions from least to most frequently changed. Copy the dependency manifest and install before you copy the source code.",
    tuningNotes:
      "Compare the last two steps. Editing source code rebuilds two layers; editing package.json rebuilds four.",
    complexity: "Build time grows with the number of layers at or after the first change.",
    diagram: {
      width: 540,
      height: 340,
      nodes: LAYER_NODES,
      edges: LAYER_EDGES,
      steps: [
        {
          title: "First build",
          text: "Nothing is cached, so every layer is built from scratch.",
          active: ["l1", "l2", "l3", "l4", "l5"],
          hidden: layerMarkers([], [1, 2, 3, 4, 5]),
        },
        {
          title: "Rebuild with no changes",
          text: "Every instruction and input matches the cache, so every layer is reused and the build finishes almost instantly.",
          active: ["l1", "l2", "l3", "l4", "l5"],
          hidden: layerMarkers([1, 2, 3, 4, 5], []),
        },
        {
          title: "Edit a source file",
          text: "COPY . . sees different files, so that layer is a cache miss. The layer after it is rebuilt too. The two layers above stay cached.",
          failed: ["l4"],
          active: ["l5"],
          hidden: layerMarkers([1, 2, 3], [4, 5]),
        },
        {
          title: "Edit package.json",
          text: "The change happens higher up, so npm install and everything after it are rebuilt. This is why the manifest is copied before the rest of the code.",
          failed: ["l2"],
          active: ["l3", "l4", "l5"],
          hidden: layerMarkers([1], [2, 3, 4, 5]),
        },
      ],
    },
  },
  {
    id: "container-lifecycle",
    name: "Container lifecycle",
    type: "Lifecycle",
    tagline: "A container moves between created, running, paused, stopped and removed.",
    description:
      "A container is created from an image, started, and can then be paused, stopped, started again or removed. docker run is shorthand for docker create followed by docker start. Stopping a container keeps its filesystem changes until it is removed.",
    howItWorks: [
      "docker create builds the container's writable layer and configuration without running it.",
      "docker start runs the main process. Paused containers are frozen with the cgroup freezer.",
      "docker stop sends SIGTERM, then SIGKILL after a grace period (10 seconds by default).",
      "docker rm deletes the container and its writable layer. Named volumes are kept unless you pass -v.",
    ],
    strengths: [
      "A small set of states that is easy to reason about.",
      "A stopped container can be started again with its data intact.",
      "Containers are cheap to throw away and replace.",
    ],
    weaknesses: [
      "Data in the writable layer is lost on docker rm; use volumes for data that must survive.",
      "Apps that ignore SIGTERM wait out the full grace period and are then killed.",
      "Stopped containers pile up if you never remove them (docker run --rm helps).",
    ],
    whenToUse:
      "Use this to understand why data disappears after docker rm, and what docker stop really does to your process.",
    tuningNotes:
      "Each step names the command that makes the transition. The highlighted arrow is that transition.",
    complexity: "Every transition is a single API call to the daemon.",
    diagram: {
      width: 760,
      height: 340,
      nodes: [
        { id: "created", label: "Created", sub: "not running", x: 20, y: 130 },
        { id: "running", label: "Running", sub: "main process alive", x: 230, y: 130 },
        { id: "stopped", label: "Stopped", sub: "exited", x: 440, y: 130 },
        { id: "removed", label: "Removed", sub: "writable layer gone", x: 610, y: 130, w: 130 },
        { id: "paused", label: "Paused", sub: "processes frozen", x: 230, y: 260 },
      ],
      edges: [
        { from: "created", to: "running" },
        { from: "running", to: "paused" },
        { from: "running", to: "stopped" },
        { from: "stopped", to: "removed" },
      ],
      steps: [
        {
          title: "docker create",
          text: "The container exists with its configuration and a writable layer, but no process is running.",
          active: ["created"],
        },
        {
          title: "docker start",
          text: "The main process starts. (docker run does the create and this start in one command.)",
          active: ["running"],
          flow: ["created", "running"],
        },
        {
          title: "docker pause",
          text: "All processes in the container are frozen. They keep their memory but get no CPU time.",
          active: ["paused"],
          flow: ["running", "paused"],
        },
        {
          title: "docker unpause",
          text: "The processes are resumed exactly where they were.",
          active: ["running"],
          flow: ["paused", "running"],
        },
        {
          title: "docker stop",
          text: "The process receives SIGTERM to shut down cleanly. If it is still alive after the grace period, it is killed with SIGKILL.",
          active: ["stopped"],
          flow: ["running", "stopped"],
        },
        {
          title: "docker start again",
          text: "A stopped container can be started again. Files it wrote are still in its writable layer.",
          active: ["running"],
          flow: ["stopped", "running"],
        },
        {
          title: "docker stop, then docker rm",
          text: "Removing the container deletes its writable layer. Anything not stored in a volume is gone.",
          active: ["removed"],
          flow: ["stopped", "removed"],
        },
      ],
    },
  },
];
