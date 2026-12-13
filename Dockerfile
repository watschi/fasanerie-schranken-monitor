FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
COPY favicon.svg playwright-LICENSE.txt playwright-NOTICE.txt playwright-ThirdPartyNotices.txt LICENSE lizenzen.html server.mjs api.mjs model.mjs legal.mjs app.mjs index.html style.css kiosk.html kiosk.mjs kiosk.css ./
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 CMD ["node","-e","fetch('http://127.0.0.1:'+process.env.PORT+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node","server.mjs"]
