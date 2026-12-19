import { API_URL } from "./api.js";
import { getMasterAdminToken } from "./masterAdminAuth.js";
import { resolveSafeServiceMediaUrl, resolveServiceIcon } from "../data/serviceIcons.js";
import { fetchInFlightGet } from "./inFlightGet.js";

const PUBLIC_CATEGORIES_CACHE_KEY = "sm_marketplace_public_categories_v1";

function publicUrl(path = "") {
  return `${API_URL}/api/marketplace${path}`;
}

function adminCatalogUrl(path = "") {
  return `${API_URL}/api/master-admin/catalog${path}`;
}

function adminHeaders() {
  const token = getMasterAdminToken();
  return {
    "Content-Type": "application/json",
    "X-Requested-With": "XMLHttpRequest",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function parseJsonResponse(response, fallbackMessage) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success === false) {
    const err = new Error(data.message || fallbackMessage);
    err.status = response.status;
    err.payload = data;
    throw err;
  }
  return data;
}

export function formatPublicCategoryForUi(cat = {}) {
  const scopeList = Array.isArray(cat.scopeOfWork) ? cat.scopeOfWork : [];
  const delivList = Array.isArray(cat.deliverables) ? cat.deliverables : [];
  const featuresList = Array.isArray(cat.features) ? cat.features : [];
  return {
    ...cat,
    id: cat.id || cat._id || "",
    image: resolveServiceIcon(cat, API_URL),
    coverImageResolved: resolveSafeServiceMediaUrl(cat.coverImageUrl, API_URL),
    description: cat.shortDescription || cat.description || "",
    overview: cat.fullDescription || cat.shortDescription || "",
    deliverables: delivList,
    clientRequirements: scopeList,
    scopeOfWork: scopeList,
    features: featuresList,
    subcategories: Array.isArray(cat.subcategories) ? cat.subcategories : [],
    skills: Array.isArray(cat.skills) ? cat.skills : [],
  };
}

export function readCachedPublicCategories() {
  try {
    const raw = localStorage.getItem(PUBLIC_CATEGORIES_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed?.categories)) return null;
    return parsed.categories.map(formatPublicCategoryForUi);
  } catch {
    return null;
  }
}

function writeCachedPublicCategories(categories = []) {
  try {
    if (!Array.isArray(categories) || categories.length === 0) return;
    localStorage.setItem(
      PUBLIC_CATEGORIES_CACHE_KEY,
      JSON.stringify({
        savedAt: Date.now(),
        categories,
      })
    );
  } catch {
    // Ignore storage quota issues.
  }
}

export async function fetchPublicCategories({
  visibility = "all",
  search = "",
  featured = false,
  includeSubcategories = false,
  useNetworkFallbackCache = false,
} = {}) {
  const params = new URLSearchParams();
  if (visibility) params.set("visibility", visibility);
  if (search.trim()) params.set("search", search.trim());
  if (featured) params.set("featured", "true");
  if (includeSubcategories) params.set("includeSubcategories", "true");

  try {
    const response = await fetchInFlightGet(
      publicUrl(`/categories?${params.toString()}`),
      { method: "GET", credentials: "omit" }
    );
    const data = await parseJsonResponse(
      response,
      "Unable to load service categories."
    );
    const categories = (data.categories || []).map(formatPublicCategoryForUi);
    if (!search.trim() && !featured && categories.length > 0) {
      writeCachedPublicCategories(data.categories || []);
    }
    return {
      ...data,
      categories,
      fromCache: false,
    };
  } catch (err) {
    if (useNetworkFallbackCache) {
      const cached = readCachedPublicCategories();
      if (cached && cached.length > 0) {
        return {
          success: true,
          categories: cached,
          total: cached.length,
          fromCache: true,
          networkError: err.message,
        };
      }
    }
    throw err;
  }
}

export async function fetchPublicCategoryBySlug(slug) {
  const response = await fetch(
    publicUrl(`/categories/${encodeURIComponent(slug)}`),
    { method: "GET" }
  );
  const data = await parseJsonResponse(
    response,
    "Unable to load service category details."
  );
  return {
    ...data,
    category: data.category ? formatPublicCategoryForUi(data.category) : null,
  };
}

export async function fetchPublicCategorySubcategories(categoryId) {
  const response = await fetch(
    publicUrl(`/categories/${encodeURIComponent(categoryId)}/subcategories`),
    { method: "GET" }
  );
  return parseJsonResponse(response, "Unable to load service subcategories.");
}

export async function fetchPublicCategorySkills(
  categoryId,
  { subcategoryId = "", skillType = "", search = "" } = {}
) {
  const params = new URLSearchParams();
  if (subcategoryId) params.set("subcategoryId", subcategoryId);
  if (skillType) params.set("skillType", skillType);
  if (search.trim()) params.set("search", search.trim());
  const qs = params.toString();
  const response = await fetch(
    publicUrl(
      `/categories/${encodeURIComponent(categoryId)}/skills${qs ? `?${qs}` : ""}`
    ),
    { method: "GET" }
  );
  return parseJsonResponse(response, "Unable to load category skills.");
}

export async function fetchCategoryFreelancerFilters(slug) {
  const response = await fetch(
    publicUrl(`/categories/${encodeURIComponent(slug)}/freelancer-filters`),
    { method: "GET" }
  );
  const data = await parseJsonResponse(
    response,
    "Unable to load category filter options."
  );
  return {
    ...data,
    category: data.category ? formatPublicCategoryForUi(data.category) : null,
  };
}

export async function fetchCategoryFreelancers(
  slug,
  {
    page = 1,
    primaryPage,
    additionalPage,
    limit = 12,
    search = "",
    subcategory = "",
    skills = [],
    minPrice = "",
    maxPrice = "",
    experience = "",
    availability = "",
    language = "",
    sort = "recommended",
  } = {}
) {
  const params = new URLSearchParams();
  params.set("page", String(page));
  if (primaryPage) params.set("primaryPage", String(primaryPage));
  if (additionalPage) params.set("additionalPage", String(additionalPage));
  params.set("limit", String(limit));
  if (search.trim()) params.set("search", search.trim());
  if (subcategory) params.set("subcategory", subcategory);
  if (Array.isArray(skills) && skills.length > 0) {
    params.set("skills", skills.join(","));
  }
  if (minPrice !== "" && minPrice !== null && minPrice !== undefined) {
    params.set("minPrice", String(minPrice));
  }
  if (maxPrice !== "" && maxPrice !== null && maxPrice !== undefined) {
    params.set("maxPrice", String(maxPrice));
  }
  if (experience) params.set("experience", experience);
  if (availability) params.set("availability", availability);
  if (language) params.set("language", language);
  if (sort) params.set("sort", sort);

  const response = await fetch(
    publicUrl(
      `/categories/${encodeURIComponent(slug)}/freelancers?${params.toString()}`
    ),
    { method: "GET" }
  );
  const data = await parseJsonResponse(
    response,
    "Unable to load category freelancers."
  );
  const freelancers = Array.isArray(data.freelancers) ? data.freelancers : [];
  const primaryFreelancers = Array.isArray(data.primaryFreelancers)
    ? data.primaryFreelancers
    : freelancers.filter((f) => f.isPrimaryService !== false);
  const primaryIds = new Set(primaryFreelancers.map((f) => f.publicId));
  const additionalFreelancers = (
    Array.isArray(data.additionalFreelancers)
      ? data.additionalFreelancers
      : freelancers.filter((f) => f.isPrimaryService === false)
  ).filter((f) => !primaryIds.has(f.publicId));

  return {
    ...data,
    category: data.category ? formatPublicCategoryForUi(data.category) : null,
    primaryFreelancers,
    additionalFreelancers,
    freelancers,
    primaryTotal:
      data.primaryTotal ?? data.primaryPagination?.total ?? primaryFreelancers.length,
    additionalTotal:
      data.additionalTotal ??
      data.additionalPagination?.total ??
      additionalFreelancers.length,
  };
}

export async function fetchPublicFreelancerProfile(publicId) {
  const response = await fetch(
    publicUrl(`/freelancers/${encodeURIComponent(publicId)}`),
    { method: "GET" }
  );
  return parseJsonResponse(
    response,
    "Unable to load freelancer profile."
  );
}

/* ---------- Master Admin Catalog APIs ---------- */

export async function fetchAdminCatalogStats() {
  const response = await fetch(adminCatalogUrl("/stats"), {
    method: "GET",
    headers: adminHeaders(),
  });
  return parseJsonResponse(response, "Unable to load catalog statistics.");
}

export async function fetchAdminCategories({
  search = "",
  status = "active",
  visibility = "",
  featured = "",
  sortBy = "displayOrder",
  sortDir = "asc",
  page = 1,
  limit = 15,
} = {}) {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("limit", String(limit));
  params.set("sortBy", sortBy);
  params.set("sortDir", sortDir);
  if (search.trim()) params.set("search", search.trim());
  if (status) params.set("status", status);
  if (visibility) params.set("visibility", visibility);
  if (featured !== "") params.set("featured", String(featured));

  const response = await fetch(
    adminCatalogUrl(`/categories?${params.toString()}`),
    {
      method: "GET",
      headers: adminHeaders(),
    }
  );
  const data = await parseJsonResponse(
    response,
    "Unable to load admin service categories."
  );
  const items = Array.isArray(data.categories)
    ? data.categories
    : Array.isArray(data.rows)
      ? data.rows
      : [];
  const total = data.pagination?.total ?? data.total ?? items.length;
  const totalPages = data.pagination?.totalPages ?? data.totalPages ?? 1;
  return {
    ...data,
    categories: items,
    rows: items,
    total,
    totalPages,
  };
}

export async function createAdminCategory(payload) {
  const response = await fetch(adminCatalogUrl("/categories"), {
    method: "POST",
    headers: adminHeaders(),
    body: JSON.stringify(payload),
  });
  return parseJsonResponse(response, "Unable to create service category.");
}

export async function getAdminCategory(id) {
  const response = await fetch(
    adminCatalogUrl(`/categories/${encodeURIComponent(id)}`),
    {
      method: "GET",
      headers: adminHeaders(),
    }
  );
  return parseJsonResponse(response, "Unable to load service category details.");
}

export async function updateAdminCategory(id, payload) {
  const response = await fetch(
    adminCatalogUrl(`/categories/${encodeURIComponent(id)}`),
    {
      method: "PATCH",
      headers: adminHeaders(),
      body: JSON.stringify(payload),
    }
  );
  return parseJsonResponse(response, "Unable to update service category.");
}

export async function setAdminCategoryStatus(id, isActive) {
  const response = await fetch(
    adminCatalogUrl(`/categories/${encodeURIComponent(id)}/status`),
    {
      method: "PATCH",
      headers: adminHeaders(),
      body: JSON.stringify({ isActive }),
    }
  );
  return parseJsonResponse(response, "Unable to update category status.");
}

export async function archiveAdminCategory(id) {
  const response = await fetch(
    adminCatalogUrl(`/categories/${encodeURIComponent(id)}/archive`),
    {
      method: "POST",
      headers: adminHeaders(),
      body: JSON.stringify({}),
    }
  );
  return parseJsonResponse(response, "Unable to archive category.");
}

export async function restoreAdminCategory(id, activate = true) {
  const response = await fetch(
    adminCatalogUrl(`/categories/${encodeURIComponent(id)}/restore`),
    {
      method: "POST",
      headers: adminHeaders(),
      body: JSON.stringify({ activate }),
    }
  );
  return parseJsonResponse(response, "Unable to restore category.");
}

export async function reorderAdminCategories(items = []) {
  const response = await fetch(adminCatalogUrl("/categories/reorder"), {
    method: "PATCH",
    headers: adminHeaders(),
    body: JSON.stringify({ items }),
  });
  return parseJsonResponse(response, "Unable to reorder service categories.");
}

/* ---------- Master Admin Subcategories ---------- */

export async function fetchAdminSubcategories({
  categoryId = "",
  status = "active",
  search = "",
  page = 1,
  limit = 20,
} = {}) {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("limit", String(limit));
  if (categoryId) params.set("categoryId", categoryId);
  if (status) params.set("status", status);
  if (search.trim()) params.set("search", search.trim());

  const response = await fetch(
    adminCatalogUrl(`/subcategories?${params.toString()}`),
    {
      method: "GET",
      headers: adminHeaders(),
    }
  );
  const data = await parseJsonResponse(
    response,
    "Unable to load subcategories."
  );
  const items = Array.isArray(data.subcategories)
    ? data.subcategories
    : Array.isArray(data.rows)
      ? data.rows
      : [];
  const total = data.pagination?.total ?? data.total ?? items.length;
  const totalPages = data.pagination?.totalPages ?? data.totalPages ?? 1;
  return {
    ...data,
    subcategories: items,
    rows: items,
    total,
    totalPages,
  };
}

export async function createAdminSubcategory(payload) {
  const response = await fetch(adminCatalogUrl("/subcategories"), {
    method: "POST",
    headers: adminHeaders(),
    body: JSON.stringify(payload),
  });
  return parseJsonResponse(response, "Unable to create subcategory.");
}

export async function updateAdminSubcategory(id, payload) {
  const response = await fetch(
    adminCatalogUrl(`/subcategories/${encodeURIComponent(id)}`),
    {
      method: "PATCH",
      headers: adminHeaders(),
      body: JSON.stringify(payload),
    }
  );
  return parseJsonResponse(response, "Unable to update subcategory.");
}

export async function setAdminSubcategoryStatus(id, isActive) {
  const response = await fetch(
    adminCatalogUrl(`/subcategories/${encodeURIComponent(id)}/status`),
    {
      method: "PATCH",
      headers: adminHeaders(),
      body: JSON.stringify({ isActive }),
    }
  );
  return parseJsonResponse(response, "Unable to update subcategory status.");
}

export async function archiveAdminSubcategory(id) {
  const response = await fetch(
    adminCatalogUrl(`/subcategories/${encodeURIComponent(id)}/archive`),
    {
      method: "POST",
      headers: adminHeaders(),
      body: JSON.stringify({}),
    }
  );
  return parseJsonResponse(response, "Unable to archive subcategory.");
}

export async function restoreAdminSubcategory(id, activate = true) {
  const response = await fetch(
    adminCatalogUrl(`/subcategories/${encodeURIComponent(id)}/restore`),
    {
      method: "POST",
      headers: adminHeaders(),
      body: JSON.stringify({ activate }),
    }
  );
  return parseJsonResponse(response, "Unable to restore subcategory.");
}

/* ---------- Master Admin Skills ---------- */

export async function fetchAdminSkills({
  categoryId = "",
  subcategoryId = "",
  skillType = "",
  status = "active",
  search = "",
  page = 1,
  limit = 20,
} = {}) {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("limit", String(limit));
  if (categoryId) params.set("categoryId", categoryId);
  if (subcategoryId) params.set("subcategoryId", subcategoryId);
  if (skillType) params.set("skillType", skillType);
  if (status) params.set("status", status);
  if (search.trim()) params.set("search", search.trim());

  const response = await fetch(adminCatalogUrl(`/skills?${params.toString()}`), {
    method: "GET",
    headers: adminHeaders(),
  });
  const data = await parseJsonResponse(response, "Unable to load skills.");
  const items = Array.isArray(data.skills)
    ? data.skills
    : Array.isArray(data.rows)
      ? data.rows
      : [];
  const total = data.pagination?.total ?? data.total ?? items.length;
  const totalPages = data.pagination?.totalPages ?? data.totalPages ?? 1;
  return {
    ...data,
    skills: items,
    rows: items,
    total,
    totalPages,
  };
}

export async function createAdminSkill(payload) {
  const response = await fetch(adminCatalogUrl("/skills"), {
    method: "POST",
    headers: adminHeaders(),
    body: JSON.stringify(payload),
  });
  return parseJsonResponse(response, "Unable to create skill.");
}

export async function updateAdminSkill(id, payload) {
  const response = await fetch(
    adminCatalogUrl(`/skills/${encodeURIComponent(id)}`),
    {
      method: "PATCH",
      headers: adminHeaders(),
      body: JSON.stringify(payload),
    }
  );
  return parseJsonResponse(response, "Unable to update skill.");
}

export async function setAdminSkillStatus(id, isActive) {
  const response = await fetch(
    adminCatalogUrl(`/skills/${encodeURIComponent(id)}/status`),
    {
      method: "PATCH",
      headers: adminHeaders(),
      body: JSON.stringify({ isActive }),
    }
  );
  return parseJsonResponse(response, "Unable to update skill status.");
}

export async function archiveAdminSkill(id) {
  const response = await fetch(
    adminCatalogUrl(`/skills/${encodeURIComponent(id)}/archive`),
    {
      method: "POST",
      headers: adminHeaders(),
      body: JSON.stringify({}),
    }
  );
  return parseJsonResponse(response, "Unable to archive skill.");
}

export async function restoreAdminSkill(id, activate = true) {
  const response = await fetch(
    adminCatalogUrl(`/skills/${encodeURIComponent(id)}/restore`),
    {
      method: "POST",
      headers: adminHeaders(),
      body: JSON.stringify({ activate }),
    }
  );
  return parseJsonResponse(response, "Unable to restore skill.");
}
