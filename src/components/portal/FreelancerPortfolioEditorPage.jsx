import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useBlocker, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  CheckCircle2,
  Eye,
  Film,
  HardDrive,
  ImagePlus,
  Loader2,
  Monitor,
  Pencil,
  RefreshCw,
  Save,
  Smartphone,
  Star,
  Tag,
  Trash2,
  Undo2,
  UploadCloud,
} from "lucide-react";
import { PortalDashboardShell } from "./PortalLayout.jsx";
import { usePortalAuth } from "../../context/portalAuth.jsx";
import { usePublicServicesCatalog } from "../../hooks/usePublicServicesCatalog.js";
import {
  fetchPublicCategorySkills,
  fetchPublicCategorySubcategories,
} from "../../utils/marketplaceApi.js";
import {
  createFreelancerPortfolio,
  deleteFreelancerPortfolioImage,
  deleteFreelancerPortfolioVideo,
  getFreelancerPortfolioById,
  getFreelancerPortfolioQuota,
  updateFreelancerPortfolio,
  uploadFreelancerPortfolioImage,
  uploadFreelancerPortfolioVideo,
} from "../../utils/portalAuthApi.js";
import {
  BYTES_PER_MB,
  formatBinaryMb,
  formatBytesHuman,
  isProtectedApiMediaUrl,
  isValidHttpUrl,
  MAX_IMAGES_PER_PROJECT,
  MAX_PORTFOLIO_PROJECTS,
  MAX_PORTFOLIO_STORAGE_BYTES,
  MAX_VIDEOS_PER_PROJECT,
  resolvePortfolioMediaUrl,
  validateLocalImageFile,
  validateLocalVideoFile,
} from "../../utils/portfolioMedia.js";
import { API_URL } from "../../utils/api.js";
import PortfolioShowcaseSection from "../marketplace/PortfolioShowcaseSection.jsx";

const inputClass =
  "min-h-[42px] w-full rounded-md border border-[#d5c5a3] bg-white px-3 py-2 text-sm text-[#111d36] outline-none transition focus:border-[#092754] focus:ring-2 focus:ring-[#092754]/15";

const DEFAULT_QUOTA = {
  maxProjects: MAX_PORTFOLIO_PROJECTS,
  maxImagesPerProject: MAX_IMAGES_PER_PROJECT,
  maxVideosPerProject: MAX_VIDEOS_PER_PROJECT,
  storageLimitBytes: MAX_PORTFOLIO_STORAGE_BYTES,
  storageLimitMb: 100,
  usedBytes: 0,
  usedMb: 0,
  remainingBytes: MAX_PORTFOLIO_STORAGE_BYTES,
  remainingMb: 100,
  projectCount: 0,
  imageCount: 0,
  videoCount: 0,
  isOverQuota: false,
};

function makeEmptyForm(defaultSlug = "", defaultName = "", defaultCategoryId = "") {
  return {
    title: "",
    categoryId: defaultCategoryId,
    serviceSlug: defaultSlug,
    serviceName: defaultName,
    subcategoryIds: [],
    skillIds: [],
    skillsUsedText: "",
    externalUrl: "",
    projectDuration: "",
    completionDate: "",
    categoryTag: defaultName || "",
    description: "",
    status: "PUBLISHED",
  };
}

export default function FreelancerPortfolioEditorPage() {
  const { projectId: routeProjectId = "" } = useParams();
  const navigate = useNavigate();
  const { user, logout } = usePortalAuth();
  const {
    categories: liveCategories,
    loading: catalogLoading,
  } = usePublicServicesCatalog({
    visibility: "all",
    includeSubcategories: false,
    useNetworkFallbackCache: true,
  });

  const [activeProjectId, setActiveProjectId] = useState(routeProjectId);
  const isEditMode = Boolean(activeProjectId);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveStepLabel, setSaveStepLabel] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [formError, setFormError] = useState("");
  const [mediaError, setMediaError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [quota, setQuota] = useState(DEFAULT_QUOTA);

  const [form, setForm] = useState(makeEmptyForm());
  const [initialSnapshot, setInitialSnapshot] = useState("");

  // Media management state (queued until Save Changes so Cancel never mutates DB!)
  const [savedImages, setSavedImages] = useState([]);
  const [queuedImages, setQueuedImages] = useState([]);
  const [savedVideo, setSavedVideo] = useState(null);
  const [queuedVideo, setQueuedVideo] = useState(null);

  // Catalog options for selected category
  const [subcategories, setSubcategories] = useState([]);
  const [categorySkills, setCategorySkills] = useState([]);
  const [optionsLoading, setOptionsLoading] = useState(false);

  // Responsive preview state
  const [mobileView, setMobileView] = useState("editor"); // 'editor' | 'preview'
  const [previewViewport, setPreviewViewport] = useState("desktop"); // 'desktop' | 'mobile'
  const [confirmCancel, setConfirmCancel] = useState(false);

  // Object URL tracking for strict memory cleanup
  const objectUrlsRef = useRef(new Set());
  const bypassBlockerRef = useRef(false);
  const imageInputRef = useRef(null);
  const videoInputRef = useRef(null);
  const replaceImageInputRef = useRef(null);
  const replaceImageTargetRef = useRef(null);
  const replaceVideoInputRef = useRef(null);

  const trackObjectUrl = useCallback((file) => {
    const url = URL.createObjectURL(file);
    objectUrlsRef.current.add(url);
    return url;
  }, []);

  const revokeObjectUrl = useCallback((url) => {
    if (!url || !String(url).startsWith("blob:")) return;
    try {
      URL.revokeObjectURL(url);
    } catch {
      // ignore revoke errors
    }
    objectUrlsRef.current.delete(url);
  }, []);

  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      for (const u of urls) {
        try {
          URL.revokeObjectURL(u);
        } catch {
          // ignore
        }
      }
      urls.clear();
    };
  }, []);

  const applyLoadedItem = useCallback((item) => {
    const nextForm = {
      title: item.title || "",
      categoryId: item.categoryId || "",
      serviceSlug: item.serviceSlug || "",
      serviceName: item.serviceName || "",
      subcategoryIds: Array.isArray(item.subcategoryIds) ? item.subcategoryIds : [],
      skillIds: Array.isArray(item.skillIds) ? item.skillIds : [],
      skillsUsedText: Array.isArray(item.skillsUsed) ? item.skillsUsed.join(", ") : "",
      externalUrl: item.externalUrl || "",
      projectDuration: item.projectDuration || "",
      completionDate: item.completionDate || "",
      categoryTag: item.categoryTag || item.serviceName || "",
      description: item.description || "",
      status: item.status || (item.isVisible === false ? "DRAFT" : "PUBLISHED"),
    };
    setForm(nextForm);
    setInitialSnapshot(JSON.stringify(nextForm));
    setSavedImages(
      Array.isArray(item.images)
        ? item.images.map((im, idx) => ({
            ...im,
            id: im.id || im._id,
            order: idx,
            pendingDelete: false,
            replaceFile: null,
            replacePreviewUrl: "",
          }))
        : []
    );
    setQueuedImages([]);
    setSavedVideo(
      item.video && item.video.url
        ? {
            ...item.video,
            pendingDelete: false,
            replaceFile: null,
            replacePreviewUrl: "",
          }
        : null
    );
    setQueuedVideo(null);
  }, []);

  const loadInitial = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      if (routeProjectId) {
        const res = await getFreelancerPortfolioById(routeProjectId);
        if (res.quota) setQuota(res.quota);
        if (!res.item) {
          setLoadError("Portfolio project not found.");
        } else {
          setActiveProjectId(res.item.id || res.item._id || routeProjectId);
          applyLoadedItem(res.item);
        }
      } else {
        setActiveProjectId("");
        const res = await getFreelancerPortfolioQuota();
        if (res.quota) setQuota(res.quota);
        const firstCat = liveCategories[0];
        const initForm = makeEmptyForm(
          firstCat?.slug || "video-editing",
          firstCat?.name || "Video Editing",
          firstCat?.id || ""
        );
        setForm(initForm);
        setInitialSnapshot(JSON.stringify(initForm));
      }
    } catch (err) {
      setLoadError(err?.message || "Unable to load portfolio editor.");
    } finally {
      setLoading(false);
    }
  }, [routeProjectId, applyLoadedItem, liveCategories]);

  useEffect(() => {
    if (!catalogLoading || routeProjectId) {
      loadInitial();
    }
  }, [catalogLoading, routeProjectId, loadInitial]);

  // Resolve matching category object and load category subcategories & skills
  const selectedCategory = useMemo(() => {
    return (
      liveCategories.find(
        (c) =>
          (form.categoryId && c.id === form.categoryId) ||
          (form.serviceSlug && c.slug === form.serviceSlug)
      ) || null
    );
  }, [liveCategories, form.categoryId, form.serviceSlug]);

  useEffect(() => {
    let active = true;
    const catId = selectedCategory?.id;
    if (!catId) {
      setSubcategories([]);
      setCategorySkills([]);
      return undefined;
    }
    setOptionsLoading(true);
    Promise.all([
      fetchPublicCategorySubcategories(catId).catch(() => ({ subcategories: [] })),
      fetchPublicCategorySkills(catId).catch(() => ({ skills: [] })),
    ])
      .then(([subRes, skRes]) => {
        if (!active) return;
        setSubcategories(Array.isArray(subRes.subcategories) ? subRes.subcategories : []);
        setCategorySkills(Array.isArray(skRes.skills) ? skRes.skills : []);
      })
      .finally(() => {
        if (active) setOptionsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCategory?.id]);

  // Media calculations & projected quota check
  const activeSavedImages = useMemo(
    () => savedImages.filter((im) => !im.pendingDelete),
    [savedImages]
  );

  const totalActiveImages = activeSavedImages.length + queuedImages.length;
  const hasSavedVideoActive = Boolean(savedVideo && !savedVideo.pendingDelete);
  const hasActiveVideo = hasSavedVideoActive || Boolean(queuedVideo);

  const mediaDelta = useMemo(() => {
    let freedBytes = 0;
    let addedBytes = 0;
    let hasPendingMediaChanges = false;

    for (const im of savedImages) {
      if (im.pendingDelete) {
        freedBytes += Math.max(0, Number(im.sizeBytes) || 0);
        hasPendingMediaChanges = true;
      } else if (im.replaceFile) {
        freedBytes += Math.max(0, Number(im.sizeBytes) || 0);
        addedBytes += im.replaceFile.size;
        hasPendingMediaChanges = true;
      }
    }
    for (const qImg of queuedImages) {
      addedBytes += qImg.file.size;
      hasPendingMediaChanges = true;
    }
    if (savedVideo) {
      if (savedVideo.pendingDelete) {
        freedBytes += Math.max(0, Number(savedVideo.sizeBytes) || 0);
        hasPendingMediaChanges = true;
      } else if (savedVideo.replaceFile) {
        freedBytes += Math.max(0, Number(savedVideo.sizeBytes) || 0);
        addedBytes += savedVideo.replaceFile.size;
        hasPendingMediaChanges = true;
      }
    }
    if (queuedVideo) {
      addedBytes += queuedVideo.file.size;
      hasPendingMediaChanges = true;
    }

    const originalSavedOrder = savedImages.map((i, idx) => `${i.id}:${idx}:${Boolean(i.isThumbnail)}`).join("|");
    const projectedUsedBytes = Math.max(0, (quota.usedBytes || 0) - freedBytes + addedBytes);
    const projectedRemainingBytes = Math.max(
      0,
      MAX_PORTFOLIO_STORAGE_BYTES - projectedUsedBytes
    );
    const exceedsStorage = projectedUsedBytes > MAX_PORTFOLIO_STORAGE_BYTES;

    return {
      freedBytes,
      addedBytes,
      projectedUsedBytes,
      projectedRemainingBytes,
      exceedsStorage,
      hasPendingMediaChanges,
      originalSavedOrder,
    };
  }, [savedImages, queuedImages, savedVideo, queuedVideo, quota.usedBytes]);

  const formDirty = Boolean(initialSnapshot && JSON.stringify(form) !== initialSnapshot);
  const isDirty = formDirty || mediaDelta.hasPendingMediaChanges;

  // Browser navigation protection
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty &&
      !saving &&
      !bypassBlockerRef.current &&
      currentLocation.pathname !== nextLocation.pathname
  );

  useEffect(() => {
    if (!isDirty || saving) return undefined;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty, saving]);

  const projectLimitReached = !isEditMode && (quota.projectCount || 0) >= MAX_PORTFOLIO_PROJECTS;

  const handleCategoryChange = (e) => {
    const slug = e.target.value;
    const cat = liveCategories.find((c) => c.slug === slug);
    setForm((prev) => ({
      ...prev,
      categoryId: cat?.id || "",
      serviceSlug: slug,
      serviceName: cat?.name || slug,
      categoryTag:
        !prev.categoryTag || prev.categoryTag === prev.serviceName
          ? cat?.name || slug
          : prev.categoryTag,
      subcategoryIds: [],
      skillIds: [],
    }));
  };

  const toggleSubcategory = (subId) => {
    setForm((prev) => {
      const exists = prev.subcategoryIds.includes(subId);
      return {
        ...prev,
        subcategoryIds: exists
          ? prev.subcategoryIds.filter((id) => id !== subId)
          : [...prev.subcategoryIds, subId],
      };
    });
  };

  const toggleCategorySkill = (sk) => {
    setForm((prev) => {
      const exists = prev.skillIds.includes(sk.id);
      const nextIds = exists
        ? prev.skillIds.filter((id) => id !== sk.id)
        : [...prev.skillIds, sk.id];
      const existingText = prev.skillsUsedText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      let nextTextArr = existingText;
      if (!exists && !existingText.some((s) => s.toLowerCase() === sk.name.toLowerCase())) {
        nextTextArr = [...existingText, sk.name];
      } else if (exists) {
        nextTextArr = existingText.filter((s) => s.toLowerCase() !== sk.name.toLowerCase());
      }
      return {
        ...prev,
        skillIds: nextIds,
        skillsUsedText: nextTextArr.join(", "),
      };
    });
  };

  /* ---------- Image Queue & Replace Handlers ---------- */
  const handleSelectNewImages = (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;
    setMediaError("");

    let runningCount = totalActiveImages;
    let runningBytes = mediaDelta.projectedUsedBytes;
    const accepted = [];

    for (const file of files) {
      if (runningCount >= MAX_IMAGES_PER_PROJECT) {
        setMediaError(`Maximum of ${MAX_IMAGES_PER_PROJECT} images per project allowed.`);
        break;
      }
      const errMsg = validateLocalImageFile(file);
      if (errMsg) {
        setMediaError(errMsg);
        continue;
      }
      if (runningBytes + file.size > MAX_PORTFOLIO_STORAGE_BYTES) {
        const freeMb = formatBinaryMb(
          Math.max(0, MAX_PORTFOLIO_STORAGE_BYTES - runningBytes),
          2
        );
        setMediaError(
          `Not enough storage space for "${file.name}" (${formatBinaryMb(file.size, 2)} MB). Remaining storage: ${freeMb} MB.`
        );
        break;
      }
      runningCount += 1;
      runningBytes += file.size;
      accepted.push({
        tempId: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl: trackObjectUrl(file),
        isThumbnail: runningCount === 1 && activeSavedImages.length === 0 && accepted.length === 0,
      });
    }

    if (accepted.length > 0) {
      setQueuedImages((prev) => [...prev, ...accepted]);
    }
  };

  const handleRemoveQueuedImage = (tempId) => {
    setMediaError("");
    setQueuedImages((prev) => {
      const target = prev.find((q) => q.tempId === tempId);
      if (target?.previewUrl) revokeObjectUrl(target.previewUrl);
      const next = prev.filter((q) => q.tempId !== tempId);
      if (target?.isThumbnail && next.length > 0) {
        next[0] = { ...next[0], isThumbnail: true };
      }
      return next;
    });
  };

  const handleToggleDeleteSavedImage = (imageId) => {
    setMediaError("");
    setSavedImages((prev) =>
      prev.map((im) => {
        if (im.id !== imageId) return im;
        if (!im.pendingDelete && im.replacePreviewUrl) {
          revokeObjectUrl(im.replacePreviewUrl);
        }
        return {
          ...im,
          pendingDelete: !im.pendingDelete,
          replaceFile: null,
          replacePreviewUrl: "",
        };
      })
    );
  };

  const triggerReplaceSavedImage = (imageId) => {
    replaceImageTargetRef.current = imageId;
    replaceImageInputRef.current?.click();
  };

  const handleReplaceImageFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    const targetId = replaceImageTargetRef.current;
    replaceImageTargetRef.current = null;
    if (!file || !targetId) return;
    setMediaError("");

    const errMsg = validateLocalImageFile(file);
    if (errMsg) {
      setMediaError(errMsg);
      return;
    }

    const existingImg = savedImages.find((im) => im.id === targetId);
    if (!existingImg) return;
    const prevAdded = existingImg.replaceFile ? existingImg.replaceFile.size : 0;
    const prevFreed = existingImg.replaceFile ? existingImg.sizeBytes : 0;
    const nextProjected =
      mediaDelta.projectedUsedBytes - prevAdded + prevFreed - existingImg.sizeBytes + file.size;

    if (nextProjected > MAX_PORTFOLIO_STORAGE_BYTES) {
      setMediaError(
        `Replacement "${file.name}" (${formatBinaryMb(file.size, 2)} MB) would exceed the 100 MB storage quota.`
      );
      return;
    }

    const previewUrl = trackObjectUrl(file);
    setSavedImages((prev) =>
      prev.map((im) => {
        if (im.id !== targetId) return im;
        if (im.replacePreviewUrl) revokeObjectUrl(im.replacePreviewUrl);
        return {
          ...im,
          pendingDelete: false,
          replaceFile: file,
          replacePreviewUrl: previewUrl,
        };
      })
    );
  };

  const handleCancelReplaceImage = (imageId) => {
    setSavedImages((prev) =>
      prev.map((im) => {
        if (im.id !== imageId) return im;
        if (im.replacePreviewUrl) revokeObjectUrl(im.replacePreviewUrl);
        return { ...im, replaceFile: null, replacePreviewUrl: "" };
      })
    );
  };

  const handleSetThumbnailSaved = (imageId) => {
    setSavedImages((prev) =>
      prev.map((im) => ({ ...im, isThumbnail: im.id === imageId }))
    );
    setQueuedImages((prev) => prev.map((q) => ({ ...q, isThumbnail: false })));
  };

  const handleSetThumbnailQueued = (tempId) => {
    setSavedImages((prev) => prev.map((im) => ({ ...im, isThumbnail: false })));
    setQueuedImages((prev) =>
      prev.map((q) => ({ ...q, isThumbnail: q.tempId === tempId }))
    );
  };

  const handleMoveSavedImage = (imageId, direction) => {
    setSavedImages((prev) => {
      const idx = prev.findIndex((i) => i.id === imageId);
      if (idx < 0) return prev;
      const targetIdx = idx + direction;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, moved);
      return copy.map((im, i) => ({ ...im, order: i }));
    });
  };

  /* ---------- Video Queue & Replace Handlers ---------- */
  const handleSelectVideo = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setMediaError("");

    if (hasActiveVideo && !(savedVideo && !savedVideo.pendingDelete)) {
      setMediaError("Maximum of 1 video per project allowed. Remove the queued video first.");
      return;
    }

    const errMsg = validateLocalVideoFile(file);
    if (errMsg) {
      setMediaError(errMsg);
      return;
    }

    if (savedVideo && !savedVideo.pendingDelete) {
      // Replacing existing saved video
      const prevReplaceSize = savedVideo.replaceFile ? savedVideo.replaceFile.size : 0;
      const baseWithoutThisReplace =
        mediaDelta.projectedUsedBytes -
        prevReplaceSize +
        (savedVideo.replaceFile ? savedVideo.sizeBytes : 0);
      const nextProjected = baseWithoutThisReplace - savedVideo.sizeBytes + file.size;

      if (nextProjected > MAX_PORTFOLIO_STORAGE_BYTES) {
        setMediaError(
          `Replacement video (${formatBinaryMb(file.size, 2)} MB) would exceed the 100 MB storage quota.`
        );
        return;
      }
      const previewUrl = trackObjectUrl(file);
      if (savedVideo.replacePreviewUrl) revokeObjectUrl(savedVideo.replacePreviewUrl);
      setSavedVideo((prev) => ({
        ...prev,
        pendingDelete: false,
        replaceFile: file,
        replacePreviewUrl: previewUrl,
      }));
    } else {
      // New queued video
      const prevQueuedSize = queuedVideo?.file?.size || 0;
      const nextProjected = mediaDelta.projectedUsedBytes - prevQueuedSize + file.size;
      if (nextProjected > MAX_PORTFOLIO_STORAGE_BYTES) {
        const remMb = formatBinaryMb(
          Math.max(0, MAX_PORTFOLIO_STORAGE_BYTES - (mediaDelta.projectedUsedBytes - prevQueuedSize)),
          2
        );
        setMediaError(
          `Video (${formatBinaryMb(file.size, 2)} MB) exceeds remaining storage (${remMb} MB).`
        );
        return;
      }
      const previewUrl = trackObjectUrl(file);
      if (queuedVideo?.previewUrl) revokeObjectUrl(queuedVideo.previewUrl);
      setQueuedVideo({ file, previewUrl });
    }
  };

  const handleRemoveQueuedVideo = () => {
    setMediaError("");
    if (queuedVideo?.previewUrl) revokeObjectUrl(queuedVideo.previewUrl);
    setQueuedVideo(null);
  };

  const handleToggleDeleteSavedVideo = () => {
    setMediaError("");
    setSavedVideo((prev) => {
      if (!prev) return null;
      if (!prev.pendingDelete && prev.replacePreviewUrl) {
        revokeObjectUrl(prev.replacePreviewUrl);
      }
      return {
        ...prev,
        pendingDelete: !prev.pendingDelete,
        replaceFile: null,
        replacePreviewUrl: "",
      };
    });
  };

  const handleCancelReplaceVideo = () => {
    setSavedVideo((prev) => {
      if (!prev) return null;
      if (prev.replacePreviewUrl) revokeObjectUrl(prev.replacePreviewUrl);
      return { ...prev, replaceFile: null, replacePreviewUrl: "" };
    });
  };

  /* ---------- Live Preview Item Builder ---------- */
  const previewProject = useMemo(() => {
    const previewImages = [
      ...activeSavedImages.map((im) => ({
        id: im.id,
        url: im.replacePreviewUrl || im.url,
        originalName: im.replaceFile?.name || im.originalName,
        isThumbnail: Boolean(im.isThumbnail),
      })),
      ...queuedImages.map((q) => ({
        id: q.tempId,
        url: q.previewUrl,
        originalName: q.file.name,
        isThumbnail: Boolean(q.isThumbnail),
      })),
    ];

    const thumbObj =
      previewImages.find((im) => im.isThumbnail) || previewImages[0] || null;

    let previewVideo = null;
    if (savedVideo && !savedVideo.pendingDelete) {
      previewVideo = {
        url: savedVideo.replacePreviewUrl || savedVideo.url,
        mimeType: "video/mp4",
        originalName: savedVideo.replaceFile?.name || savedVideo.originalName,
      };
    } else if (queuedVideo) {
      previewVideo = {
        url: queuedVideo.previewUrl,
        mimeType: "video/mp4",
        originalName: queuedVideo.file.name,
      };
    }

    const skillsArr = form.skillsUsedText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const subNames = subcategories
      .filter((s) => form.subcategoryIds.includes(s.id))
      .map((s) => s.name);

    return {
      id: "live-preview",
      title: form.title.trim() || "Untitled Portfolio Project",
      serviceSlug: form.serviceSlug || "more-services",
      serviceName: selectedCategory?.name || form.serviceName || "Service Category",
      categoryTag: form.categoryTag.trim() || selectedCategory?.name || form.serviceName,
      subcategories: subNames,
      description:
        form.description.trim() ||
        "Your project summary, key deliverables, and outcomes will appear here.",
      skillsUsed: skillsArr,
      externalUrl: isValidHttpUrl(form.externalUrl) ? form.externalUrl.trim() : "",
      projectDuration: form.projectDuration.trim(),
      completionDate: form.completionDate.trim(),
      status: form.status,
      images: previewImages,
      video: previewVideo,
      thumbnailUrl: thumbObj?.url || "",
      _isUnsavedPreview: isDirty,
    };
  }, [
    activeSavedImages,
    queuedImages,
    savedVideo,
    queuedVideo,
    form,
    subcategories,
    selectedCategory,
    isDirty,
  ]);

  /* ---------- Save Project + Commit Media Pipeline ---------- */
  const handleSave = async (e) => {
    e.preventDefault();
    setFormError("");
    setMediaError("");
    setSuccessMsg("");

    if (projectLimitReached) {
      setFormError(
        `Maximum limit of ${MAX_PORTFOLIO_PROJECTS} portfolio projects reached. Delete an existing project first.`
      );
      return;
    }

    if (form.title.trim().length < 3) {
      setFormError("Project title must be at least 3 characters.");
      return;
    }
    if (form.description.trim().length < 15) {
      setFormError("Project description must be at least 15 characters.");
      return;
    }
    if (form.externalUrl.trim() && !isValidHttpUrl(form.externalUrl)) {
      setFormError("Project / Live Demo URL must start with http:// or https://.");
      return;
    }
    if (mediaDelta.exceedsStorage) {
      setFormError(
        `Projected media usage (${formatBinaryMb(mediaDelta.projectedUsedBytes, 2)} MB) exceeds your 100 MB storage quota. Remove or shrink media before saving.`
      );
      return;
    }

    setSaving(true);
    setUploadProgress(0);

    try {
      const payload = {
        title: form.title.trim(),
        categoryId: selectedCategory?.id || form.categoryId || undefined,
        serviceSlug: form.serviceSlug,
        serviceName: selectedCategory?.name || form.serviceName,
        subcategoryIds: form.subcategoryIds,
        skillIds: form.skillIds,
        skillsUsed: form.skillsUsedText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        externalUrl: form.externalUrl.trim(),
        projectDuration: form.projectDuration.trim(),
        completionDate: form.completionDate.trim(),
        categoryTag: form.categoryTag.trim(),
        description: form.description.trim(),
        status: form.status,
      };

      let targetProjectId = activeProjectId;
      let latestItem = null;

      if (!targetProjectId) {
        setSaveStepLabel("Creating portfolio project…");
        const createdRes = await createFreelancerPortfolio(payload);
        latestItem = createdRes.item;
        targetProjectId = latestItem.id || latestItem._id;
        setActiveProjectId(targetProjectId);
        if (createdRes.quota) setQuota(createdRes.quota);
      } else {
        // Step 1: Delete pending media FIRST so freed quota becomes immediately available
        const imagesToDelete = savedImages.filter((im) => im.pendingDelete);
        for (const im of imagesToDelete) {
          setSaveStepLabel(`Removing image ${im.originalName || ""}…`);
          const delRes = await deleteFreelancerPortfolioImage(targetProjectId, im.id);
          latestItem = delRes.item;
          if (delRes.quota) setQuota(delRes.quota);
        }

        if (savedVideo?.pendingDelete) {
          setSaveStepLabel("Removing existing project video…");
          const delVidRes = await deleteFreelancerPortfolioVideo(targetProjectId);
          latestItem = delVidRes.item;
          if (delVidRes.quota) setQuota(delVidRes.quota);
        }

        // Step 2: Update metadata, image order, and cover selection
        setSaveStepLabel("Saving project details…");
        const survivingImages = savedImages.filter((im) => !im.pendingDelete);
        const chosenSavedThumb = survivingImages.find((im) => im.isThumbnail);
        const patchRes = await updateFreelancerPortfolio(targetProjectId, {
          ...payload,
          imageOrder: survivingImages.map((im) => im.id),
          ...(chosenSavedThumb ? { thumbnailImageId: chosenSavedThumb.id } : {}),
        });
        latestItem = patchRes.item;
        if (patchRes.quota) setQuota(patchRes.quota);
      }

      // Step 3: Process saved image replacements
      const imagesToReplace = savedImages.filter(
        (im) => !im.pendingDelete && im.replaceFile
      );
      for (const im of imagesToReplace) {
        setSaveStepLabel(`Replacing image ${im.replaceFile.name}…`);
        setUploadProgress(0);
        const repRes = await uploadFreelancerPortfolioImage(
          targetProjectId,
          im.replaceFile,
          {
            replaceImageId: im.id,
            onProgress: setUploadProgress,
          }
        );
        latestItem = repRes.item;
        if (repRes.quota) setQuota(repRes.quota);
        revokeObjectUrl(im.replacePreviewUrl);
      }

      // Step 4: Upload newly queued images
      let uploadedCoverId = "";
      for (let i = 0; i < queuedImages.length; i += 1) {
        const qImg = queuedImages[i];
        setSaveStepLabel(
          `Uploading image ${i + 1} of ${queuedImages.length}: ${qImg.file.name}…`
        );
        setUploadProgress(0);
        const prevIds = new Set(
          (latestItem?.images || []).map((x) => String(x.id || x._id))
        );
        const upRes = await uploadFreelancerPortfolioImage(targetProjectId, qImg.file, {
          onProgress: setUploadProgress,
        });
        latestItem = upRes.item;
        if (upRes.quota) setQuota(upRes.quota);
        if (qImg.isThumbnail && Array.isArray(latestItem?.images)) {
          const added = latestItem.images.find(
            (x) => !prevIds.has(String(x.id || x._id))
          );
          if (added) uploadedCoverId = String(added.id || added._id);
        }
        revokeObjectUrl(qImg.previewUrl);
      }

      if (uploadedCoverId) {
        const thumbRes = await updateFreelancerPortfolio(targetProjectId, {
          thumbnailImageId: uploadedCoverId,
        });
        latestItem = thumbRes.item;
      }

      // Step 5: Process video replacement or upload
      if (savedVideo && !savedVideo.pendingDelete && savedVideo.replaceFile) {
        setSaveStepLabel(`Replacing video: ${savedVideo.replaceFile.name}…`);
        setUploadProgress(0);
        const vidRes = await uploadFreelancerPortfolioVideo(
          targetProjectId,
          savedVideo.replaceFile,
          { replace: true, onProgress: setUploadProgress }
        );
        latestItem = vidRes.item;
        if (vidRes.quota) setQuota(vidRes.quota);
        revokeObjectUrl(savedVideo.replacePreviewUrl);
      } else if (queuedVideo) {
        setSaveStepLabel(`Uploading video: ${queuedVideo.file.name}…`);
        setUploadProgress(0);
        const vidRes = await uploadFreelancerPortfolioVideo(
          targetProjectId,
          queuedVideo.file,
          { replace: false, onProgress: setUploadProgress }
        );
        latestItem = vidRes.item;
        if (vidRes.quota) setQuota(vidRes.quota);
        revokeObjectUrl(queuedVideo.previewUrl);
      }

      if (latestItem) {
        applyLoadedItem(latestItem);
      }

      bypassBlockerRef.current = true;
      setSuccessMsg(
        routeProjectId
          ? "Portfolio project changes saved."
          : "Portfolio project created and saved."
      );
      navigate("/freelancer/portfolio", {
        state: {
          flashSuccess: routeProjectId
            ? `"${form.title.trim()}" updated successfully.`
            : `"${form.title.trim()}" created successfully.`,
        },
      });
    } catch (err) {
      if (err?.quota) setQuota(err.quota);
      setFormError(err?.message || "Failed to save portfolio project.");
      // Refresh latest item state if project already exists on server so retries stay accurate
      if (activeProjectId) {
        try {
          const fresh = await getFreelancerPortfolioById(activeProjectId);
          if (fresh.quota) setQuota(fresh.quota);
        } catch {
          // ignore
        }
      }
    } finally {
      setSaving(false);
      setSaveStepLabel("");
      setUploadProgress(0);
    }
  };

  const handleCancelClick = () => {
    if (isDirty) {
      setConfirmCancel(true);
    } else {
      navigate("/freelancer/portfolio");
    }
  };

  return (
    <PortalDashboardShell
      roleLabel="Freelancer Portal"
      user={user}
      activeSection="Portfolio"
      onLogout={logout}
    >
      <section className="space-y-4">
        {/* Top Editor Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3.5 shadow-sm">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#455168]">
              <Link
                to="/freelancer/portfolio"
                className="inline-flex items-center gap-1 text-[#092754] hover:underline"
              >
                <ArrowLeft size={14} /> Portfolio
              </Link>
              <span>/</span>
              <span>{isEditMode ? "Edit Project" : "Add New Project"}</span>
              {isDirty ? (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                  Unsaved Changes
                </span>
              ) : null}
            </div>
            <h1
              className="mt-1 text-xl font-extrabold text-[#092754] sm:text-2xl"
              style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
            >
              {isEditMode ? `Editing: ${form.title || "Portfolio Project"}` : "Create Portfolio Project"}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span className="rounded-md border border-[#e2d2ae] bg-[#fff8e9] px-2.5 py-1.5 text-[#092754]">
              Projects: {quota.projectCount || 0} / {MAX_PORTFOLIO_PROJECTS}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 ${
                mediaDelta.exceedsStorage
                  ? "border-red-300 bg-red-50 text-red-800"
                  : "border-[#e2d2ae] bg-[#fff8e9] text-[#092754]"
              }`}
            >
              <HardDrive size={13} className="text-[#8c5e0f]" />
              Projected: {formatBinaryMb(mediaDelta.projectedUsedBytes, 2)} / 100 MB
            </span>
          </div>
        </div>

        {/* Navigation Blocker Inline Prompt */}
        {blocker.state === "blocked" ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 shadow-sm"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-700" />
              <div>
                <p className="font-bold">Unsaved portfolio changes</p>
                <p>Leave without saving? Any edits and queued media uploads will be lost.</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => blocker.reset()}
                className="rounded-md border border-[#e2d2ae] bg-white px-3 py-1.5 font-bold text-[#092754]"
              >
                Keep Editing
              </button>
              <button
                type="button"
                onClick={() => blocker.proceed()}
                className="rounded-md bg-red-700 px-3 py-1.5 font-bold text-white"
              >
                Discard &amp; Leave
              </button>
            </div>
          </div>
        ) : null}

        {confirmCancel ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950"
          >
            <p className="font-bold">
              Discard unsaved changes and return to Portfolio? Saved database records will remain unchanged.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmCancel(false)}
                className="rounded-md border border-[#e2d2ae] bg-white px-3 py-1.5 font-bold text-[#092754]"
              >
                Continue Editing
              </button>
              <button
                type="button"
                onClick={() => {
                  bypassBlockerRef.current = true;
                  navigate("/freelancer/portfolio");
                }}
                className="rounded-md bg-red-700 px-3 py-1.5 font-bold text-white"
              >
                Discard Changes
              </button>
            </div>
          </div>
        ) : null}

        {loading ? (
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="h-96 animate-pulse rounded-md border border-[#e2d2ae] bg-[#fffdf8] lg:col-span-7" />
            <div className="h-96 animate-pulse rounded-md border border-[#e2d2ae] bg-[#fffdf8] lg:col-span-5" />
          </div>
        ) : loadError ? (
          <div className="rounded-md border border-red-200 bg-red-50 p-6 text-center text-sm text-red-800">
            <AlertCircle size={28} className="mx-auto text-red-700" />
            <p className="mt-2 font-bold">{loadError}</p>
            <div className="mt-4 flex justify-center gap-2">
              <button
                type="button"
                onClick={loadInitial}
                className="inline-flex items-center gap-1 rounded-md bg-[#092754] px-3 py-2 text-xs font-bold text-white"
              >
                <RefreshCw size={13} /> Retry
              </button>
              <Link
                to="/freelancer/portfolio"
                className="inline-flex items-center gap-1 rounded-md border border-[#e2d2ae] bg-white px-3 py-2 text-xs font-bold text-[#092754]"
              >
                Back to Portfolio
              </Link>
            </div>
          </div>
        ) : (
          <>
            {projectLimitReached ? (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900"
              >
                <div className="flex items-start gap-2">
                  <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                  <div>
                    <p className="font-bold">Project limit reached ({MAX_PORTFOLIO_PROJECTS}/{MAX_PORTFOLIO_PROJECTS})</p>
                    <p>You already have {MAX_PORTFOLIO_PROJECTS} portfolio projects. Delete or edit an existing project to manage your work.</p>
                  </div>
                </div>
                <Link
                  to="/freelancer/portfolio"
                  className="rounded-md bg-[#092754] px-3 py-1.5 font-bold text-white"
                >
                  View Projects
                </Link>
              </div>
            ) : null}

            {/* Mobile/Tablet View Switcher */}
            <div className="flex rounded-md border border-[#e2d2ae] bg-[#fff8e9] p-1 lg:hidden">
              <button
                type="button"
                onClick={() => setMobileView("editor")}
                className={`flex-1 rounded py-2 text-xs font-bold transition ${
                  mobileView === "editor"
                    ? "bg-[#092754] text-white"
                    : "text-[#092754]"
                }`}
              >
                <Pencil size={13} className="mr-1 inline" /> Project Editor
              </button>
              <button
                type="button"
                onClick={() => setMobileView("preview")}
                className={`flex-1 rounded py-2 text-xs font-bold transition ${
                  mobileView === "preview"
                    ? "bg-[#092754] text-white"
                    : "text-[#092754]"
                }`}
              >
                <Eye size={13} className="mr-1 inline" /> Live Preview
              </button>
            </div>

            <div className="grid items-start gap-5 lg:grid-cols-12">
              {/* LEFT: Full Inline Form + Media Manager */}
              <form
                onSubmit={handleSave}
                className={`space-y-5 rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-4 shadow-sm sm:p-5 lg:col-span-7 ${
                  mobileView === "preview" ? "hidden lg:block" : ""
                }`}
              >
                {formError ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-md border border-[#f0b4b4] bg-[#fef2f2] p-3 text-xs text-[#991b1b]"
                  >
                    <AlertCircle size={15} className="mt-0.5 shrink-0" />
                    <span>{formError}</span>
                  </div>
                ) : null}

                {successMsg ? (
                  <div
                    role="status"
                    className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800"
                  >
                    <CheckCircle2 size={15} />
                    <span>{successMsg}</span>
                  </div>
                ) : null}

                {/* Section 1: Basic Information & Category */}
                <div className="space-y-3.5">
                  <h2 className="border-b border-[#ede1c6] pb-2 text-sm font-extrabold uppercase tracking-wide text-[#092754]">
                    1. Project Information
                  </h2>

                  <div>
                    <label htmlFor="ed-title" className="mb-1 block text-xs font-bold text-[#092754]">
                      Project Title *
                    </label>
                    <input
                      id="ed-title"
                      required
                      maxLength={160}
                      value={form.title}
                      onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                      placeholder="e.g. D2C Skincare Commercial 30s Performance Ad"
                      className={inputClass}
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="ed-category" className="mb-1 block text-xs font-bold text-[#092754]">
                        Service Category *
                      </label>
                      <select
                        id="ed-category"
                        value={form.serviceSlug}
                        onChange={handleCategoryChange}
                        className={inputClass}
                      >
                        {form.serviceSlug &&
                        !liveCategories.some((c) => c.slug === form.serviceSlug) ? (
                          <option value={form.serviceSlug}>
                            {form.serviceName || form.serviceSlug} (Saved)
                          </option>
                        ) : null}
                        {liveCategories.map((c) => (
                          <option key={c.slug} value={c.slug}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="ed-tag" className="mb-1 block text-xs font-bold text-[#092754]">
                        Display Category Label
                      </label>
                      <input
                        id="ed-tag"
                        maxLength={100}
                        value={form.categoryTag}
                        onChange={(e) => setForm((p) => ({ ...p, categoryTag: e.target.value }))}
                        placeholder="e.g. Brand Commercial"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  {/* Subcategories */}
                  {optionsLoading ? (
                    <p className="text-xs text-[#5c667d]">Loading category specializations &amp; skills…</p>
                  ) : (
                    <>
                      {subcategories.length > 0 ? (
                        <div>
                          <span className="mb-1.5 block text-xs font-bold text-[#092754]">
                            Subcategories / Specializations
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {subcategories.map((sub) => {
                              const checked = form.subcategoryIds.includes(sub.id);
                              return (
                                <button
                                  key={sub.id}
                                  type="button"
                                  onClick={() => toggleSubcategory(sub.id)}
                                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                                    checked
                                      ? "border-[#092754] bg-[#092754] text-white"
                                      : "border-[#e2d2ae] bg-white text-[#092754] hover:bg-[#fff8e9]"
                                  }`}
                                >
                                  <Tag size={11} /> {sub.name}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ) : null}

                      {categorySkills.length > 0 ? (
                        <div>
                          <span className="mb-1.5 block text-xs font-bold text-[#092754]">
                            Catalog Skills &amp; Tools (click to toggle)
                          </span>
                          <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto rounded-md border border-[#ede1c6] bg-white p-2">
                            {categorySkills.map((sk) => {
                              const checked = form.skillIds.includes(sk.id);
                              return (
                                <button
                                  key={sk.id}
                                  type="button"
                                  onClick={() => toggleCategorySkill(sk)}
                                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition ${
                                    checked
                                      ? "border-[#8c5e0f] bg-[#8c5e0f] text-white"
                                      : "border-[#e2d2ae] bg-[#fffdf8] text-[#092754] hover:bg-[#fff8e9]"
                                  }`}
                                >
                                  {sk.name}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ) : null}
                    </>
                  )}

                  <div>
                    <label htmlFor="ed-skills" className="mb-1 block text-xs font-bold text-[#092754]">
                      Technologies &amp; Tools Used (comma-separated, max 15)
                    </label>
                    <input
                      id="ed-skills"
                      value={form.skillsUsedText}
                      onChange={(e) => setForm((p) => ({ ...p, skillsUsedText: e.target.value }))}
                      placeholder="e.g. Premiere Pro, After Effects, DaVinci Resolve"
                      className={inputClass}
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label htmlFor="ed-duration" className="mb-1 block text-xs font-bold text-[#092754]">
                        Project Duration
                      </label>
                      <input
                        id="ed-duration"
                        maxLength={60}
                        value={form.projectDuration}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, projectDuration: e.target.value }))
                        }
                        placeholder="e.g. 2 weeks"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label htmlFor="ed-date" className="mb-1 block text-xs font-bold text-[#092754]">
                        Completion Month
                      </label>
                      <input
                        id="ed-date"
                        type="month"
                        value={
                          /^\d{4}-\d{2}$/.test(form.completionDate)
                            ? form.completionDate
                            : ""
                        }
                        onChange={(e) =>
                          setForm((p) => ({ ...p, completionDate: e.target.value }))
                        }
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label htmlFor="ed-url" className="mb-1 block text-xs font-bold text-[#092754]">
                        Live Demo / Project URL
                      </label>
                      <input
                        id="ed-url"
                        type="url"
                        value={form.externalUrl}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, externalUrl: e.target.value }))
                        }
                        placeholder="https://..."
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label htmlFor="ed-desc" className="text-xs font-bold text-[#092754]">
                        Project Description * (min 15 characters)
                      </label>
                      <span className="text-[11px] text-[#5c667d]">
                        {form.description.length} / 2000
                      </span>
                    </div>
                    <textarea
                      id="ed-desc"
                      rows={4}
                      required
                      maxLength={2000}
                      value={form.description}
                      onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                      placeholder="Describe client objective, your creative/technical process, deliverables, and measurable outcome…"
                      className={`${inputClass} min-h-[104px] resize-y`}
                    />
                  </div>
                </div>

                {/* Section 2: Media Upload & Quota Management */}
                <div className="space-y-4 border-t border-[#ede1c6] pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-extrabold uppercase tracking-wide text-[#092754]">
                      2. Project Media &amp; Quota
                    </h2>
                    <span className="text-xs font-semibold text-[#455168]">
                      Remaining after changes:{" "}
                      <strong
                        className={
                          mediaDelta.exceedsStorage ? "text-red-700" : "text-[#092754]"
                        }
                      >
                        {formatBinaryMb(mediaDelta.projectedRemainingBytes, 2)} MB / 100 MB
                      </strong>
                    </span>
                  </div>

                  {/* Quota Meter */}
                  <div className="rounded-md border border-[#e2d2ae] bg-[#fff8e9] p-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-[#092754]">
                      <span>
                        Storage: {formatBinaryMb(mediaDelta.projectedUsedBytes, 2)} MB / 100 MB
                      </span>
                      <span>
                        Images: {totalActiveImages}/{MAX_IMAGES_PER_PROJECT} · Video:{" "}
                        {hasActiveVideo ? 1 : 0}/{MAX_VIDEOS_PER_PROJECT}
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#e9d9b4]">
                      <div
                        className={`h-full rounded-full transition-all ${
                          mediaDelta.exceedsStorage
                            ? "bg-red-600"
                            : mediaDelta.projectedUsedBytes > 80 * BYTES_PER_MB
                              ? "bg-amber-600"
                              : "bg-[#092754]"
                        }`}
                        style={{
                          width: `${Math.min(
                            100,
                            (mediaDelta.projectedUsedBytes / MAX_PORTFOLIO_STORAGE_BYTES) * 100
                          )}%`,
                        }}
                      />
                    </div>
                    {quota.isOverQuota && mediaDelta.exceedsStorage ? (
                      <p className="mt-1.5 font-semibold text-red-700">
                        Account storage exceeds 100 MB. Delete existing images or video before uploading new files.
                      </p>
                    ) : null}
                  </div>

                  {mediaError ? (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-md border border-[#f0b4b4] bg-[#fef2f2] p-3 text-xs text-[#991b1b]"
                    >
                      <AlertCircle size={15} className="mt-0.5 shrink-0" />
                      <span>{mediaError}</span>
                    </div>
                  ) : null}

                  {/* Images Uploader (Max 5, Max 5 MB each) */}
                  <div className="space-y-2.5 rounded-md border border-[#e2d2ae] bg-white p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-extrabold text-[#092754]">
                          Project Images ({totalActiveImages} / {MAX_IMAGES_PER_PROJECT})
                        </p>
                        <p className="text-[11px] text-[#5c667d]">
                          JPEG, PNG, WebP, or GIF · Max 5 MB per image · Preview before saving
                        </p>
                      </div>
                      <input
                        ref={imageInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        multiple
                        onChange={handleSelectNewImages}
                        className="hidden"
                      />
                      <input
                        ref={replaceImageInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        onChange={handleReplaceImageFile}
                        className="hidden"
                      />
                      <button
                        type="button"
                        disabled={
                          totalActiveImages >= MAX_IMAGES_PER_PROJECT ||
                          mediaDelta.projectedRemainingBytes <= 0 ||
                          saving
                        }
                        onClick={() => imageInputRef.current?.click()}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-[#092754] px-3 py-1.5 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <ImagePlus size={14} /> Add Images
                      </button>
                    </div>

                    {savedImages.length === 0 && queuedImages.length === 0 ? (
                      <button
                        type="button"
                        onClick={() => imageInputRef.current?.click()}
                        disabled={mediaDelta.projectedRemainingBytes <= 0}
                        className="flex w-full flex-col items-center justify-center rounded-md border border-dashed border-[#d5c5a3] bg-[#fffdf8] p-5 text-center text-xs text-[#455168] hover:border-[#092754]"
                      >
                        <UploadCloud size={22} className="text-[#8c5e0f]" />
                        <span className="mt-1.5 font-bold text-[#092754]">
                          Click to select up to {MAX_IMAGES_PER_PROJECT} project images
                        </span>
                        <span className="mt-0.5 text-[11px]">
                          Files are previewed locally first and uploaded on Save.
                        </span>
                      </button>
                    ) : (
                      <div className="grid gap-3 sm:grid-cols-2">
                        {savedImages.map((im, idx) => {
                          const displaySrc =
                            im.replacePreviewUrl ||
                            resolvePortfolioMediaUrl(im.url, API_URL);
                          const displaySize = im.replaceFile
                            ? im.replaceFile.size
                            : im.sizeBytes;
                          return (
                            <div
                              key={im.id}
                              className={`flex flex-col overflow-hidden rounded-md border p-2 text-xs ${
                                im.pendingDelete
                                  ? "border-red-300 bg-red-50/70 opacity-65"
                                  : "border-[#e2d2ae] bg-[#fffdf8]"
                              }`}
                            >
                              <div className="relative h-28 overflow-hidden rounded bg-[#fff8e9]">
                                <img
                                  src={displaySrc}
                                  alt={im.originalName || "Saved project image"}
                                  crossOrigin={
                                    isProtectedApiMediaUrl(displaySrc)
                                      ? "use-credentials"
                                      : undefined
                                  }
                                  className="h-full w-full object-cover"
                                />
                                {im.isThumbnail && !im.pendingDelete ? (
                                  <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded bg-[#092754] px-1.5 py-0.5 text-[10px] font-bold text-[#ffd47a]">
                                    <Star size={10} /> Cover
                                  </span>
                                ) : null}
                                {im.replaceFile ? (
                                  <span className="absolute right-1.5 top-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                                    Replacement Pending
                                  </span>
                                ) : null}
                                {im.pendingDelete ? (
                                  <span className="absolute inset-0 flex items-center justify-center bg-red-900/50 text-xs font-extrabold text-white">
                                    Marked for Removal
                                  </span>
                                ) : null}
                              </div>
                              <div className="mt-2 flex items-center justify-between gap-2">
                                <span className="truncate font-semibold text-[#092754]">
                                  {im.replaceFile?.name || im.originalName || `Image ${idx + 1}`}
                                </span>
                                <span className="shrink-0 text-[10px] text-[#5c667d]">
                                  {formatBytesHuman(displaySize)}
                                </span>
                              </div>
                              <div className="mt-2 flex flex-wrap gap-1.5">
                                {!im.pendingDelete ? (
                                  <>
                                    {!im.isThumbnail ? (
                                      <button
                                        type="button"
                                        onClick={() => handleSetThumbnailSaved(im.id)}
                                        className="rounded border border-[#e2d2ae] bg-white px-2 py-1 text-[10px] font-bold text-[#092754]"
                                      >
                                        Set Cover
                                      </button>
                                    ) : null}
                                    <button
                                      type="button"
                                      onClick={() => triggerReplaceSavedImage(im.id)}
                                      className="inline-flex items-center gap-1 rounded border border-[#e2d2ae] bg-white px-2 py-1 text-[10px] font-bold text-[#092754]"
                                    >
                                      <ArrowLeftRight size={10} /> Replace
                                    </button>
                                    {im.replaceFile ? (
                                      <button
                                        type="button"
                                        onClick={() => handleCancelReplaceImage(im.id)}
                                        className="rounded border border-amber-300 bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-900"
                                      >
                                        Undo Replace
                                      </button>
                                    ) : null}
                                    {savedImages.length > 1 ? (
                                      <>
                                        <button
                                          type="button"
                                          disabled={idx === 0}
                                          onClick={() => handleMoveSavedImage(im.id, -1)}
                                          className="rounded border border-[#e2d2ae] bg-white px-1.5 py-1 text-[10px] font-bold disabled:opacity-40"
                                          title="Move earlier"
                                        >
                                          ↑
                                        </button>
                                        <button
                                          type="button"
                                          disabled={idx === savedImages.length - 1}
                                          onClick={() => handleMoveSavedImage(im.id, 1)}
                                          className="rounded border border-[#e2d2ae] bg-white px-1.5 py-1 text-[10px] font-bold disabled:opacity-40"
                                          title="Move later"
                                        >
                                          ↓
                                        </button>
                                      </>
                                    ) : null}
                                  </>
                                ) : null}
                                <button
                                  type="button"
                                  onClick={() => handleToggleDeleteSavedImage(im.id)}
                                  className="ml-auto inline-flex items-center gap-1 rounded border border-red-200 bg-red-50 px-2 py-1 text-[10px] font-bold text-red-700"
                                >
                                  {im.pendingDelete ? (
                                    <>
                                      <Undo2 size={10} /> Restore
                                    </>
                                  ) : (
                                    <>
                                      <Trash2 size={10} /> Remove
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>
                          );
                        })}

                        {queuedImages.map((qImg) => (
                          <div
                            key={qImg.tempId}
                            className="flex flex-col overflow-hidden rounded-md border border-[#c28b22] bg-[#fff8e9]/60 p-2 text-xs"
                          >
                            <div className="relative h-28 overflow-hidden rounded bg-[#fff8e9]">
                              <img
                                src={qImg.previewUrl}
                                alt={qImg.file.name}
                                className="h-full w-full object-cover"
                              />
                              <span className="absolute right-1.5 top-1.5 rounded bg-[#092754] px-1.5 py-0.5 text-[10px] font-bold text-[#ffd47a]">
                                Ready to Upload
                              </span>
                              {qImg.isThumbnail ? (
                                <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded bg-[#092754] px-1.5 py-0.5 text-[10px] font-bold text-[#ffd47a]">
                                  <Star size={10} /> Cover
                                </span>
                              ) : null}
                            </div>
                            <div className="mt-2 flex items-center justify-between gap-2">
                              <span className="truncate font-semibold text-[#092754]">
                                {qImg.file.name}
                              </span>
                              <span className="shrink-0 text-[10px] text-[#5c667d]">
                                {formatBytesHuman(qImg.file.size)}
                              </span>
                            </div>
                            <div className="mt-2 flex justify-between gap-1.5">
                              {!qImg.isThumbnail ? (
                                <button
                                  type="button"
                                  onClick={() => handleSetThumbnailQueued(qImg.tempId)}
                                  className="rounded border border-[#e2d2ae] bg-white px-2 py-1 text-[10px] font-bold text-[#092754]"
                                >
                                  Set Cover
                                </button>
                              ) : (
                                <span />
                              )}
                              <button
                                type="button"
                                onClick={() => handleRemoveQueuedImage(qImg.tempId)}
                                className="inline-flex items-center gap-1 rounded border border-red-200 bg-red-50 px-2 py-1 text-[10px] font-bold text-red-700"
                              >
                                <Trash2 size={10} /> Remove
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Direct MP4 Video Uploader (Max 1 per project, Max 50 MB) */}
                  <div className="space-y-2.5 rounded-md border border-[#e2d2ae] bg-white p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-extrabold text-[#092754]">
                          Project Video ({hasActiveVideo ? 1 : 0} / {MAX_VIDEOS_PER_PROJECT})
                        </p>
                        <p className="text-[11px] text-[#5c667d]">
                          Direct MP4 upload · Max 50 MB · Counts toward shared 100 MB storage
                        </p>
                      </div>
                      <input
                        ref={videoInputRef}
                        type="file"
                        accept="video/mp4,.mp4"
                        onChange={handleSelectVideo}
                        className="hidden"
                      />
                      <input
                        ref={replaceVideoInputRef}
                        type="file"
                        accept="video/mp4,.mp4"
                        onChange={handleSelectVideo}
                        className="hidden"
                      />
                      {!hasActiveVideo ? (
                        <button
                          type="button"
                          disabled={mediaDelta.projectedRemainingBytes <= 0 || saving}
                          onClick={() => videoInputRef.current?.click()}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#092754] bg-[#fff8e9] px-3 py-1.5 text-xs font-bold text-[#092754] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Film size={14} /> Upload MP4 Video
                        </button>
                      ) : null}
                    </div>

                    {savedVideo ? (
                      <div
                        className={`rounded-md border p-3 text-xs ${
                          savedVideo.pendingDelete
                            ? "border-red-300 bg-red-50/70 opacity-70"
                            : "border-[#e2d2ae] bg-[#fffdf8]"
                        }`}
                      >
                        <video
                          key={
                            savedVideo.replacePreviewUrl ||
                            resolvePortfolioMediaUrl(savedVideo.url, API_URL)
                          }
                          src={
                            savedVideo.replacePreviewUrl ||
                            resolvePortfolioMediaUrl(savedVideo.url, API_URL)
                          }
                          controls
                          preload="metadata"
                          crossOrigin={
                            !savedVideo.replacePreviewUrl &&
                            isProtectedApiMediaUrl(
                              resolvePortfolioMediaUrl(savedVideo.url, API_URL)
                            )
                              ? "use-credentials"
                              : undefined
                          }
                          className="aspect-video w-full rounded bg-black"
                        />
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="font-bold text-[#092754]">
                              {savedVideo.replaceFile?.name ||
                                savedVideo.originalName ||
                                "Project Video (MP4)"}
                            </p>
                            <p className="text-[11px] text-[#5c667d]">
                              {formatBytesHuman(
                                savedVideo.replaceFile
                                  ? savedVideo.replaceFile.size
                                  : savedVideo.sizeBytes
                              )}
                              {savedVideo.replaceFile ? " · Replacement pending save" : ""}
                              {savedVideo.pendingDelete ? " · Marked for removal" : ""}
                            </p>
                          </div>
                          <div className="flex gap-2">
                            {!savedVideo.pendingDelete ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => replaceVideoInputRef.current?.click()}
                                  className="inline-flex items-center gap-1 rounded border border-[#e2d2ae] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#092754]"
                                >
                                  <ArrowLeftRight size={11} /> Replace Video
                                </button>
                                {savedVideo.replaceFile ? (
                                  <button
                                    type="button"
                                    onClick={handleCancelReplaceVideo}
                                    className="rounded border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-900"
                                  >
                                    Undo Replace
                                  </button>
                                ) : null}
                              </>
                            ) : null}
                            <button
                              type="button"
                              onClick={handleToggleDeleteSavedVideo}
                              className="inline-flex items-center gap-1 rounded border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-bold text-red-700"
                            >
                              {savedVideo.pendingDelete ? (
                                <>
                                  <Undo2 size={11} /> Restore Video
                                </>
                              ) : (
                                <>
                                  <Trash2 size={11} /> Remove Video
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : queuedVideo ? (
                      <div className="rounded-md border border-[#c28b22] bg-[#fff8e9]/60 p-3 text-xs">
                        <video
                          key={queuedVideo.previewUrl}
                          src={queuedVideo.previewUrl}
                          controls
                          preload="metadata"
                          className="aspect-video w-full rounded bg-black"
                        />
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="font-bold text-[#092754]">{queuedVideo.file.name}</p>
                            <p className="text-[11px] text-[#5c667d]">
                              {formatBytesHuman(queuedVideo.file.size)} · Local preview ready to upload
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={handleRemoveQueuedVideo}
                            className="inline-flex items-center gap-1 rounded border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-bold text-red-700"
                          >
                            <Trash2 size={11} /> Remove Video
                          </button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>

                {/* Section 3: Publication & Privacy Controls */}
                <div className="space-y-2.5 border-t border-[#ede1c6] pt-4">
                  <h2 className="text-sm font-extrabold uppercase tracking-wide text-[#092754]">
                    3. Visibility &amp; Publication Status
                  </h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {[
                      {
                        value: "PUBLISHED",
                        title: "Published",
                        desc: "Visible on your public Scholars Mediatech profile (once your account is approved and Public Ready).",
                      },
                      {
                        value: "DRAFT",
                        title: "Draft (Private)",
                        desc: "Saved privately to your workspace. Never exposed publicly, still counts toward your 5-project & 100 MB quotas.",
                      },
                    ].map((opt) => (
                      <label
                        key={opt.value}
                        className={`cursor-pointer rounded-md border p-3 text-xs transition ${
                          form.status === opt.value
                            ? "border-[#092754] bg-[#fff8e9]"
                            : "border-[#e2d2ae] bg-white"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="pf-status"
                            value={opt.value}
                            checked={form.status === opt.value}
                            onChange={() => setForm((p) => ({ ...p, status: opt.value }))}
                            className="accent-[#092754]"
                          />
                          <span className="font-extrabold text-[#092754]">{opt.title}</span>
                        </div>
                        <p className="mt-1 pl-5 text-[11px] leading-relaxed text-[#455168]">
                          {opt.desc}
                        </p>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Upload Progress Bar during Save */}
                {saving && saveStepLabel ? (
                  <div className="rounded-md border border-[#e2d2ae] bg-[#fff8e9] p-3 text-xs">
                    <div className="flex items-center justify-between font-bold text-[#092754]">
                      <span>{saveStepLabel}</span>
                      {uploadProgress > 0 ? <span>{uploadProgress}%</span> : null}
                    </div>
                    {uploadProgress > 0 ? (
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#e9d9b4]">
                        <div
                          className="h-full rounded-full bg-[#092754] transition-all"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {/* Submit & Cancel Actions */}
                <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#ede1c6] pt-4">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleCancelClick}
                    className="min-h-[42px] rounded-md border border-[#e2d2ae] bg-white px-4 py-2 text-xs font-bold text-[#092754] hover:bg-[#fff8e9] disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving || projectLimitReached || mediaDelta.exceedsStorage}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-[#092754] px-5 py-2 text-xs font-bold text-white hover:bg-[#10376e] disabled:cursor-not-allowed disabled:opacity-55"
                  >
                    {saving ? (
                      <>
                        <Loader2 size={14} className="animate-spin" /> Saving…
                      </>
                    ) : (
                      <>
                        <Save size={14} /> {isEditMode ? "Save Changes" : "Save Project"}
                      </>
                    )}
                  </button>
                </div>
              </form>

              {/* RIGHT: Sticky Live Profile Card Preview (matches Public Profile identically) */}
              <aside
                className={`space-y-3 lg:sticky lg:top-24 lg:col-span-5 ${
                  mobileView === "editor" ? "hidden lg:block" : ""
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#e2d2ae] bg-[#fffdf8] p-3">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wide text-[#092754]">
                      Live Public Profile Preview
                    </p>
                    <p className="text-[11px] text-[#5c667d]">
                      Matches the actual public card &amp; gallery layout in real time.
                    </p>
                  </div>
                  <div className="inline-flex rounded-md border border-[#e2d2ae] bg-[#fff8e9] p-0.5 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setPreviewViewport("desktop")}
                      className={`inline-flex items-center gap-1 rounded px-2 py-1 ${
                        previewViewport === "desktop"
                          ? "bg-[#092754] text-white"
                          : "text-[#092754]"
                      }`}
                    >
                      <Monitor size={12} /> Desktop
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewViewport("mobile")}
                      className={`inline-flex items-center gap-1 rounded px-2 py-1 ${
                        previewViewport === "mobile"
                          ? "bg-[#092754] text-white"
                          : "text-[#092754]"
                      }`}
                    >
                      <Smartphone size={12} /> Mobile
                    </button>
                  </div>
                </div>

                <div
                  className={
                    previewViewport === "mobile"
                      ? "mx-auto w-full max-w-[390px] rounded-2xl border-2 border-[#092754]/20 bg-[#fff8e9] p-3 shadow-inner"
                      : "rounded-xl border border-[#e2d2ae] bg-[#fff8e9] p-3"
                  }
                >
                  <PortfolioShowcaseSection
                    items={[previewProject]}
                    forceMobileLayout={true}
                    usePrivateMediaCredentials={true}
                    showDraftBadges={true}
                    selectedProjectId="live-preview"
                    sectionTitle="Portfolio Card Preview"
                  />
                </div>
              </aside>
            </div>
          </>
        )}
      </section>
    </PortalDashboardShell>
  );
}
