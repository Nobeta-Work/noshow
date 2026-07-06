package online.faramita.backend.media.dto;

public record StoredFileUploadResponse(
    Long id,
    String downloadUrl
) {
}
