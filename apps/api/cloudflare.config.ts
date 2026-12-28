export default {
  worker: {
    name: "purusharth-studio-api",
    compatibilityDate: "2026-12-01",
    entrypoint: "./src/index.ts",
    env: {
      DB: {
        type: "d1",
        id: "2ba72ce2-5a12-4b15-9d8b-f535c94baf94",
        name: "purusharth-studio-db",
      },
      MEDIA_BUCKET: {
        type: "r2",
        name: "purusharth-studio",
      },
    },
  },
};
