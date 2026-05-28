package online.faramita.backend.guide.service;

import online.faramita.backend.auth.security.AdminUserPrincipal;
import online.faramita.backend.common.exception.BusinessException;
import online.faramita.backend.guide.dto.GuideAdminDetailResponse;
import online.faramita.backend.guide.dto.GuideAdminListItemResponse;
import online.faramita.backend.guide.dto.GuideUpsertRequest;
import online.faramita.backend.guide.mapper.GuideProjectMapper;
import online.faramita.backend.guide.model.GuideProject;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class GuideAdminService {

    private static final String ACTION_EXTERNAL_URL = "EXTERNAL_URL";
    private static final String ACTION_FILE = "FILE";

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
        String slug = normalizeRequired(request.slug());
        String title = normalizeRequired(request.title());
        String subtitle = normalizeNullable(request.subtitle());
        String description = normalizeRequired(request.description());
        String logoUrl = normalizeNullable(request.logoUrl());
        String markdownContent = normalizeRequired(request.markdownContent());

        String mainExternalUrl = firstNonBlank(request.mainExternalUrl(), request.downloadUrl());
        if (mainExternalUrl == null) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "MAIN_URL_REQUIRED", "mainExternalUrl cannot be empty");
        }

        String downloadUrl = firstNonBlank(request.downloadUrl(), mainExternalUrl);
        String mainLinkLabel = firstNonBlank(request.mainLinkLabel(), request.downloadLabel());
        String downloadLabel = firstNonBlank(request.downloadLabel(), mainLinkLabel);

        String secondaryExternalUrl = firstNonBlank(request.secondaryExternalUrl(), request.webVersionUrl());
        String webVersionUrl = firstNonBlank(request.webVersionUrl(), secondaryExternalUrl);
        String secondaryLinkLabel = firstNonBlank(request.secondaryLinkLabel(), request.webVersionLabel());
        String webVersionLabel = firstNonBlank(request.webVersionLabel(), secondaryLinkLabel);

        project.setSlug(slug);
        project.setTitle(title);
        project.setSubtitle(subtitle);
        project.setDescription(description);
        project.setLogoUrl(logoUrl);
        project.setMarkdownContent(markdownContent);
        project.setMainActionType(resolveActionType(request.mainActionType(), mainExternalUrl, request.mainFileId()));
        project.setMainExternalUrl(mainExternalUrl);
        project.setMainFileId(request.mainFileId());
        project.setMainLinkLabel(mainLinkLabel);
        project.setSecondaryActionType(resolveActionType(request.secondaryActionType(), secondaryExternalUrl, request.secondaryFileId()));
        project.setSecondaryExternalUrl(secondaryExternalUrl);
        project.setSecondaryFileId(request.secondaryFileId());
        project.setSecondaryLinkLabel(secondaryLinkLabel);
        project.setDownloadUrl(downloadUrl);
        project.setDownloadLabel(downloadLabel);
        project.setWebVersionUrl(webVersionUrl);
        project.setWebVersionLabel(webVersionLabel);
        project.setStatus(request.status());
        project.setSortOrder(defaultSortOrder(request.sortOrder()));
    }

    private void ensureSlugUnique(String slug, Long excludeId) {
        if (guideProjectMapper.countBySlugExcludingId(normalizeRequired(slug), excludeId) > 0) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "SLUG_ALREADY_EXISTS", "slug 已存在");
        }
    }

    private GuideProject requireById(Long id) {
        GuideProject project = guideProjectMapper.findById(id);
        if (project == null) {
            throw new BusinessException(HttpStatus.NOT_FOUND, "GUIDE_NOT_FOUND", "GUIDE 不存在");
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
            project.getMarkdownContent(),
            project.getMainActionType(),
            project.getMainExternalUrl(),
            project.getMainFileId(),
            project.getMainLinkLabel(),
            project.getSecondaryActionType(),
            project.getSecondaryExternalUrl(),
            project.getSecondaryFileId(),
            project.getSecondaryLinkLabel(),
            project.getDownloadUrl(),
            project.getDownloadLabel(),
            project.getWebVersionUrl(),
            project.getWebVersionLabel(),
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

    private String firstNonBlank(String... values) {
        for (String value : values) {
            String normalized = normalizeNullable(value);
            if (normalized != null) {
                return normalized;
            }
        }
        return null;
    }

    private String resolveActionType(String requestedType, String url, Long fileId) {
        String normalizedType = normalizeNullable(requestedType);
        if (normalizedType != null) {
            return normalizedType;
        }
        if (url != null) {
            return ACTION_EXTERNAL_URL;
        }
        if (fileId != null) {
            return ACTION_FILE;
        }
        return null;
    }

    private Integer defaultSortOrder(Integer sortOrder) {
        return sortOrder == null ? 0 : sortOrder;
    }

    private void requirePrincipal(AdminUserPrincipal principal) {
        if (principal == null) {
            throw new BusinessException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "请先登录");
        }
    }
}
