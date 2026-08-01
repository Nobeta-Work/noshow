package cn.nobeta.backend.media.mapper;

import cn.nobeta.backend.media.model.StoredFile;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface StoredFileMapper {

    List<StoredFile> findAll();

    StoredFile findById(@Param("id") Long id);

    int insert(StoredFile storedFile);

    int deleteById(@Param("id") Long id);
}
