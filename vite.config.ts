import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // 상대 경로로 빌드: 도메인 루트(Cloudflare·Vercel·Netlify)와 하위 경로(GitHub Pages /저장소이름/) 어디에 올려도 동작한다.
  // 이 게임은 주소(라우터)를 쓰지 않는 한 페이지 앱이라 가능하다.
  base: "./",
  build: {
    rolldownOptions: {
      output: {
        // 라이브러리(react, framer-motion)는 따로 묶는다: 이벤트·글을 고쳐 다시 배포해도 이 파일은 캐시에서 그대로 쓴다
        advancedChunks: {
          groups: [{ name: "vendor", test: /node_modules/ }],
        },
      },
    },
  },
});
