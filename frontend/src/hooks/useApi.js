import { useCallback, useEffect, useState } from 'react';

// Hook dùng chung cho mọi trang cần TẢI dữ liệu: lo giúp 3 trạng thái đang tải / lỗi / có dữ liệu.
//
//   const { data, meta, error, isLoading, reload } = useApi(getRoomTypesApi, { page: 1 });
//
// Tự gọi lại API khi params đổi. Gọi reload() sau khi thêm/sửa/xóa để lấy dữ liệu mới.
export const useApi = (apiFunction, params) => {
  const [state, setState] = useState({ body: null, error: null, isLoading: true });
  const [reloadCount, setReloadCount] = useState(0);

  // Mỗi lần render, params là một object MỚI dù nội dung y hệt. Nếu để thẳng vào mảng phụ thuộc
  // thì useEffect chạy vô hạn, nên đổi thành chuỗi để so sánh theo nội dung.
  const paramsKey = JSON.stringify(params ?? {});

  useEffect(() => {
    // Người dùng đổi bộ lọc nhanh: request cũ có thể về SAU request mới và ghi đè kết quả.
    // Khi effect chạy lại, isStale = true nên kết quả của request cũ bị bỏ qua.
    let isStale = false;

    setState((previous) => ({ ...previous, isLoading: true }));

    apiFunction(JSON.parse(paramsKey))
      .then((body) => {
        if (!isStale) setState({ body, error: null, isLoading: false });
      })
      .catch((error) => {
        if (!isStale) setState({ body: null, error, isLoading: false });
      });

    return () => {
      isStale = true;
    };
  }, [apiFunction, paramsKey, reloadCount]);

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);

  return {
    data: state.body?.data,
    meta: state.body?.meta,
    error: state.error,
    isLoading: state.isLoading,
    reload,
  };
};
