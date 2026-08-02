package cn.nobeta.backend.guide.service;

import cn.nobeta.backend.auth.security.AdminUserPrincipal;
import cn.nobeta.backend.common.enums.GuideStatus;
import cn.nobeta.backend.common.exception.BusinessException;
import cn.nobeta.backend.guide.dto.GuideAdminDetailResponse;
import cn.nobeta.backend.guide.dto.GuideAdminListItemResponse;
import cn.nobeta.backend.guide.dto.GuideUpsertRequest;
import cn.nobeta.backend.guide.mapper.GuideProjectMapper;
import cn.nobeta.backend.guide.model.GuideProject;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class GuideAdminService {

    private final GuideProjectMapper guideProjectMapper;

    public GuideAdminService(GuideProjectMapper guideProjectMapper) {
        this.guideProjectMapper = guideProjectMapper;
    }

    public List<GuideAdminListItemResponse> list() {
        return guideProjectMapper.findAdminList().stream()
            .map(project -> new GuideAdminListItemResponse(
                project.getId(),
                project.getSlug(),
                project.getTitle(),
                project.getStatus(),
                project.getSortOrder(),
                project.getUpdatedAt()
            ))
            .toList();
    }

    public GuideAdminDetailResponse detail(Long id) {
        return toAdminDetail(requireById(id));
    }

    @Transactional
    public GuideAdminDetailResponse create(GuideUpsertRequest request, AdminUserPrincipal principal) {
        requirePrincipal(principal);
        ensureSlugUnique(request.slug(), null);

        GuideProject project = new GuideProject();
        applyRequest(project, request);
        project.setCreatedBy(principal.getId());
        project.setUpdatedBy(principal.getId());

        guideProjectMapper.insert(project);
        return toAdminDetail(requireById(project.getId()));
    }

    @Transactional
    public GuideAdminDetailResponse update(Long id, GuideUpsertRequest request, AdminUserPrincipal principal) {
        requirePrincipal(principal);

        GuideProject project = requireById(id);
        ensureSlugUnique(request.slug(), id);

        applyRequest(project, request);
        project.setId(id);
        project.setUpdatedBy(principal.getId());

        guideProjectMapper.update(project);
        return toAdminDetail(requireById(id));
    }

    private void applyRequest(GuideProject project, GuideUpsertRequest request) {
        boolean redirect = request.status() == GuideStatus.REDIRECT;
        String mainUrl = normalizeNullable(request.mainUrl());
        String markdownContent = normalizeNullable(request.markdownContent());

        if (redirect && mainUrl == null) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "MAIN_URL_REQUIRED", "mainUrl is required for REDIRECT guides");
        }
        if (!redirect && markdownContent == null) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "MARKDOWN_REQUIRED", "markdownContent is required unless status is REDIRECT");
        }

        project.setSlug(normalizeRequired(request.slug()));
        project.setTitle(normalizeRequired(request.title()));
        project.setSubtitle(normalizeNullable(request.subtitle()));
        project.setDescription(normalizeRequired(request.description()));
        project.setLogoUrl(normalizeNullable(request.logoUrl()));
        project.setMainUrl(mainUrl);
        project.setMainLabel(redirect ? null : normalizeNullable(request.mainLabel()));
        project.setSubUrl(redirect ? null : normalizeNullable(request.subUrl()));
        project.setSubLabel(redirect ? null : normalizeNullable(request.subLabel()));
        project.setMarkdownContent(redirect ? null : markdownContent);
        project.setStatus(request.status());
        project.setSortOrder(defaultSortOrder(request.sortOrder()));
    }

    private void ensureSlugUnique(String slug, Long excludeId) {
        if (guideProjectMapper.countBySlugExcludingId(normalizeRequired(slug), excludeId) > 0) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "SLUG_ALREADY_EXISTS", "slug already exists");
        }
    }

    private GuideProject requireById(Long id) {
        GuideProject project = guideProjectMapper.findById(id);
        if (project == null) {
            throw new BusinessException(HttpStatus.NOT_FOUND, "GUIDE_NOT_FOUND", "GUIDE does not exist");
        }
        return project;
    }

    private GuideAdminDetailResponse toAdminDetail(GuideProject project) {
        return new GuideAdminDetailResponse(
            project.getId(),
            project.getSlug(),
            project.getTitle(),
            project.getSubtitle(),
            project.getDescription(),
            project.getLogoUrl(),
            project.getMainUrl(),
            project.getMainLabel(),
            project.getSubUrl(),
            project.getSubLabel(),
            project.getMarkdownContent(),
            project.getStatus(),
            project.getSortOrder(),
            project.getCreatedBy(),
            project.getUpdatedBy(),
            project.getCreatedAt(),
            project.getUpdatedAt()
        );
    }

    private String normalizeRequired(String value) {
        return value == null ? null : value.trim();
    }

    private String normalizeNullable(String value) {
        if (value == null) {
            return null;
        }

        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private Integer defaultSortOrder(Integer sortOrder) {
        return sortOrder == null ? 0 : sortOrder;
    }

    private void requirePrincipal(AdminUserPrincipal principal) {
        if (principal == null) {
            throw new BusinessException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Please sign in first");
        }
    }
}
