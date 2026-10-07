package cn.nobeta.backend.auth.mapper;

import cn.nobeta.backend.auth.model.AdminUser;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

@Mapper
public interface AdminUserMapper {

    long countAll();

    AdminUser findByUsername(@Param("username") String username);

    AdminUser findBySso(@Param("issuer") String issuer, @Param("subject") String subject);

    AdminUser findById(@Param("id") Long id);

    int insert(AdminUser adminUser);
}
