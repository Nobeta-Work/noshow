package online.faramita.backend.media.dto;

import java.time.LocalDateTime;

public record GalleryImageListItemResponse(
    Long id,
    String originalFilename,
    String displayName,
    String contentType,
    Long fileSize,
    Integer width,
    Integer height,
    String downloadUrl,
    Long uploadedBy,
    LocalDateTime uploadedAt
) {
}
