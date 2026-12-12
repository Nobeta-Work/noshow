package cn.nobeta.backend.media.dto;

import java.time.LocalDateTime;
import java.util.List;

public record GalleryImageListItemResponse(
    Long id,
    String originalFilename,
    String displayName,
    List<String> tags,
    boolean shown,
    String contentType,
    Long fileSize,
    Integer width,
    Integer height,
    String downloadUrl,
    Long uploadedBy,
    LocalDateTime uploadedAt
) {
}
