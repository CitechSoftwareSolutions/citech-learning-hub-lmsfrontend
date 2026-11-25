"use client";

import React, { useState, useEffect, useCallback } from "react";
import { MaterialManagementHeader, MaterialCounts } from "@/components/materials/MaterialManagementHeader";
import { MaterialToolbar } from "@/components/materials/MaterialToolbar";
import { MaterialTable } from "@/components/materials/MaterialTable";
import { MaterialCardsMobile } from "@/components/materials/MaterialCardsMobile";
import { MaterialPaginationBar } from "@/components/materials/MaterialPaginationBar";
import { CreateMaterialModal } from "@/components/materials/CreateMaterialModal";
import { MaterialDetailDrawer } from "@/components/materials/MaterialDetailDrawer";
import { DeleteMaterialModal } from "@/components/materials/DeleteMaterialModal";
import { ToastContainer, ToastMessage } from "@/components/ui/Toast";
import { Button } from "@/components/ui/Button";
import { AlertCircleIcon, RefreshCwIcon } from "@/components/ui/Icons";
import {
  getMaterials,
  createMaterial,
  createMaterialsBulk,
  updateMaterial,
  deleteMaterial,
} from "@/services/material.service";
import { getCourses } from "@/services/course.service";
import { getBatches } from "@/services/batch.service";
import { ApiError } from "@/services/api";
import {
  Material,
  MaterialFilters,
  MaterialPagination,
  CreateMaterialInput,
  CreateMaterialBulkInput,
  StudentTeam,
  formatAudience,
} from "@/types/material.types";
import type {
  MaterialFilterCourseOption,
  MaterialFilterBatchOption,
} from "@/components/materials/MaterialToolbar";

export default function AdminMaterialsPage() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [pagination, setPagination] = useState<MaterialPagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [counts, setCounts] = useState<MaterialCounts | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Filters State (default pagination: page=1, limit=20, sortBy=uploadedAt, sortOrder=desc)
  const [filters, setFilters] = useState<MaterialFilters>({
    page: 1,
    limit: 20,
    sortBy: "uploadedAt",
    sortOrder: "desc",
  });

  // Course/batch options for the scope filters. Loaded once; a failure here
  // must never block the materials list, so the selects simply stay hidden.
  const [courseOptions, setCourseOptions] = useState<MaterialFilterCourseOption[]>([]);
  const [batchOptions, setBatchOptions] = useState<MaterialFilterBatchOption[]>([]);

  // Modal / Drawer States
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [detailMaterial, setDetailMaterial] = useState<Material | null>(null);
  const [deleteModalMaterial, setDeleteModalMaterial] = useState<Material | null>(null);

  // Toast Alerts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback(
    (type: "success" | "error" | "info" | "warning", message: string, title?: string) => {
      const id = `${Date.now()}-${Math.random()}`;
      setToasts((prev) => [...prev, { id, type, title, message }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 5000);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Fetch summary counts (unfiltered query to derive metrics)
  const loadCounts = useCallback(async () => {
    try {
      const result = await getMaterials({ limit: 100 });
      const items = result.data;
      setCounts({
        total: result.pagination.total,
        shortNote: items.filter((m) => m.category === "SHORT_NOTE").length,
        summary: items.filter((m) => m.category === "SUMMARY").length,
        lectureMaterial: items.filter((m) => m.category === "LECTURE_MATERIAL").length,
        guideline: items.filter((m) => m.category === "GUIDELINE").length,
        active: items.filter((m) => m.status === "ACTIVE").length,
        noDownload: items.filter((m) => !m.allowDownload).length,
      });
    } catch {
      // Retain previous counts on transient failure
    }
  }, []);

  // Fetch Paginated & Filtered Materials from backend API
  const loadMaterials = useCallback(async () => {
    setIsLoading(true);
    setFetchError(null);
    try {
      const result = await getMaterials(filters);
      setMaterials(result.data);
      setPagination(result.pagination);
    } catch (err: unknown) {
      setMaterials([]);
      if (err instanceof ApiError && err.statusCode === 401) {
        setFetchError("Authentication required. Please log in to view materials.");
      } else if (err instanceof Error) {
        setFetchError(err.message);
      } else {
        setFetchError("Unable to connect to the Material API. Please verify backend availability.");
      }
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadMaterials();
  }, [loadMaterials]);

  useEffect(() => {
    loadCounts();
  }, [loadCounts]);

  // Load the course/batch filter options once on mount.
  useEffect(() => {
    let isMounted = true;

    async function loadScopeOptions() {
      const [courseList, batchList] = await Promise.all([
        getCourses().catch(() => []),
        getBatches().catch(() => []),
      ]);
      if (!isMounted) return;

      setCourseOptions(
        courseList.map((c) => ({
          courseId: c.courseId,
          courseName: c.courseName,
          // Bounds the week filter to the weeks each course actually has.
          durationWeeks: c.durationWeeks,
        }))
      );
      setBatchOptions(
        batchList.map((b) => ({
          batchId: b.batchId,
          batchName: b.batchName,
          courseId: b.courseId,
        }))
      );
    }

    loadScopeOptions();
    return () => {
      isMounted = false;
    };
  }, []);

  // Handlers
  const handleFilterChange = (newFilters: MaterialFilters) => {
    setFilters(newFilters);
  };

  const handleResetFilters = () => {
    setFilters({
      page: 1,
      limit: 20,
      sortBy: "uploadedAt",
      sortOrder: "desc",
    });
  };

  const handlePageChange = (newPage: number) => {
    setFilters((prev) => ({ ...prev, page: newPage }));
  };

  const handleLimitChange = (newLimit: number) => {
    setFilters((prev) => ({ ...prev, limit: newLimit, page: 1 }));
  };

  const handleCreateMaterial = async (input: CreateMaterialInput) => {
    await createMaterial(input);
    addToast("success", `"${input.title}" uploaded successfully.`, "Material Created");
    loadMaterials();
    loadCounts();
  };

  const handleCreateMaterialsBulk = async (input: CreateMaterialBulkInput) => {
    const createdList = await createMaterialsBulk(input);
    addToast(
      "success",
      `${createdList.length} material(s) uploaded successfully in bulk.`,
      "Materials Created"
    );
    loadMaterials();
    loadCounts();
  };

  const handleDeleteMaterial = async (materialId: number) => {
    const title = deleteModalMaterial?.title || "Material";
    await deleteMaterial(materialId);
    addToast("info", `"${title}" has been permanently removed.`, "Material Deleted");
    loadMaterials();
    loadCounts();
  };

  const handleToggleVisibility = async (material: Material) => {
    const isCurrentlyVisible = material.visibility === "VISIBLE" && material.status === "ACTIVE";
    const newVis = isCurrentlyVisible ? "HIDDEN" : "VISIBLE";
    const newStatus = isCurrentlyVisible ? "INACTIVE" : "ACTIVE";
    try {
      await updateMaterial(material.materialId, { visibility: newVis, status: newStatus });
      addToast(
        "success",
        `"${material.title}" is now ${newVis === "VISIBLE" ? "visible to enrolled students" : "hidden from students"}.`,
        "Visibility Updated"
      );
      loadMaterials();
      loadCounts();
      if (detailMaterial && detailMaterial.materialId === material.materialId) {
        setDetailMaterial((prev) => (prev ? { ...prev, visibility: newVis, status: newStatus } : null));
      }
    } catch {
      addToast("error", "Failed to update material visibility.", "Update Error");
    }
  };

  // Throws on failure so the drawer can keep the edit open and show why
  const handleUpdateAudience = async (material: Material, teams: StudentTeam[]) => {
    await updateMaterial(material.materialId, { audienceTeams: teams });
    addToast("success", `"${material.title}" is now visible to: ${formatAudience(teams)}.`, "Audience Updated");
    loadMaterials();
    if (detailMaterial && detailMaterial.materialId === material.materialId) {
      setDetailMaterial((prev) => (prev ? { ...prev, audienceTeams: teams } : null));
    }
  };

  const handleToggleDownload = async (material: Material) => {
    const nextAllowDownload = !material.allowDownload;
    try {
      await updateMaterial(material.materialId, { allowDownload: nextAllowDownload });
      addToast(
        "success",
        `Students can ${nextAllowDownload ? "now download" : "no longer download"} "${material.title}".`,
        "Download Access Updated"
      );
      loadMaterials();
      loadCounts();
      if (detailMaterial && detailMaterial.materialId === material.materialId) {
        setDetailMaterial((prev) =>
          prev ? { ...prev, allowDownload: nextAllowDownload } : null
        );
      }
    } catch (err: unknown) {
      addToast(
        "error",
        err instanceof Error ? err.message : "Failed to update download access.",
        "Update Error"
      );
    }
  };

  const isFiltering = Boolean(
    (filters.search && filters.search.trim().length > 0) ||
      filters.category ||
      filters.materialType ||
      filters.status ||
      filters.visibility ||
      filters.allowDownload !== undefined
  );

  return (
    <div className="w-full space-y-5 font-sans text-slate-800 dark:text-slate-200">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      {/* Header */}
      <MaterialManagementHeader
        onCreateClick={() => setIsCreateModalOpen(true)}
        counts={counts}
      />

      {/* Toolbar */}
      <MaterialToolbar
        filters={filters}
        onFilterChange={handleFilterChange}
        onResetFilters={handleResetFilters}
        onRefresh={() => {
          loadMaterials();
          loadCounts();
        }}
        isLoading={isLoading}
        courses={courseOptions}
        batches={batchOptions}
      />

      {/* Error state */}
      {fetchError && (
        <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/60 rounded-xl p-4 flex items-start gap-3 text-xs text-rose-800 dark:text-rose-300">
          <AlertCircleIcon className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-semibold block">Failed to load materials</span>
            <span className="text-rose-700 dark:text-rose-400">{fetchError}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadMaterials()}
            leftIcon={<RefreshCwIcon className="w-3.5 h-3.5" />}
            className="text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-800 hover:bg-rose-100 dark:hover:bg-rose-950/50 cursor-pointer"
          >
            Retry
          </Button>
        </div>
      )}

      {/* Content Table / Cards */}
      <MaterialTable
        materials={materials}
        isLoading={isLoading}
        onViewDetails={(mat) => setDetailMaterial(mat)}
        onDeleteClick={(mat) => setDeleteModalMaterial(mat)}
        onToggleVisibility={handleToggleVisibility}
        onToggleDownload={handleToggleDownload}
        onCreateClick={() => setIsCreateModalOpen(true)}
        isFiltering={isFiltering}
      />

      <MaterialCardsMobile
        materials={materials}
        isLoading={isLoading}
        onViewDetails={(mat) => setDetailMaterial(mat)}
        onDeleteClick={(mat) => setDeleteModalMaterial(mat)}
        onToggleVisibility={handleToggleVisibility}
        onToggleDownload={handleToggleDownload}
      />

      {/* Pagination Bar */}
      {materials.length > 0 && (
        <MaterialPaginationBar
          pagination={pagination}
          onPageChange={handlePageChange}
          onLimitChange={handleLimitChange}
          isLoading={isLoading}
        />
      )}

      {/* Modals & Drawers */}
      <CreateMaterialModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateMaterial}
        onBulkSubmit={handleCreateMaterialsBulk}
      />

      <MaterialDetailDrawer
        isOpen={Boolean(detailMaterial)}
        onClose={() => setDetailMaterial(null)}
        material={detailMaterial}
        onDeleteClick={(mat) => setDeleteModalMaterial(mat)}
        onToggleVisibility={handleToggleVisibility}
        onToggleDownload={handleToggleDownload}
        onUpdateAudience={handleUpdateAudience}
      />

      <DeleteMaterialModal
        isOpen={Boolean(deleteModalMaterial)}
        onClose={() => setDeleteModalMaterial(null)}
        material={deleteModalMaterial}
        onDelete={handleDeleteMaterial}
      />
    </div>
  );
}
