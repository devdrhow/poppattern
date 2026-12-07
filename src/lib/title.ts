import { useEffect } from "react";
import { APP_NAME } from "../config";

export function usePageTitle(page?: string): void {
  useEffect(() => {
    document.title = page ? `${page} · ${APP_NAME}` : APP_NAME;
  }, [page]);
}
