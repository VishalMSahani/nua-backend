Write-Host "Starting NUA Backend Deployment to Azure Kubernetes Service" -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Green
Write-Host ""

Write-Host "Step 1: Creating namespace..." -ForegroundColor Cyan
kubectl apply -f namespace.yaml

Write-Host ""
Write-Host "Step 2: Creating secrets..." -ForegroundColor Cyan
kubectl apply -f secrets.yaml -n nua-production

Write-Host ""
Write-Host "Step 3: Creating configmap..." -ForegroundColor Cyan
kubectl apply -f configmap.yaml -n nua-production

Write-Host ""
Write-Host "Step 4: Deploying backend application..." -ForegroundColor Cyan
kubectl apply -f deployment.yaml -n nua-production

Write-Host ""
Write-Host "Step 5: Creating service..." -ForegroundColor Cyan
kubectl apply -f service.yaml -n nua-production

Write-Host ""
Write-Host "Step 6: Setting up autoscaling..." -ForegroundColor Cyan
kubectl apply -f hpa.yaml -n nua-production

Write-Host ""
Write-Host "Step 7: Creating pod disruption budget..." -ForegroundColor Cyan
kubectl apply -f pdb.yaml -n nua-production

Write-Host ""
Write-Host "Deployment complete! Waiting for pods to be ready..." -ForegroundColor Yellow
kubectl wait --for=condition=ready pod -l app=nua-backend -n nua-production --timeout=300s

Write-Host ""
Write-Host "Deployment Status:" -ForegroundColor Green
kubectl get all -n nua-production

Write-Host ""
Write-Host "Getting service external IP (this may take a few minutes)..." -ForegroundColor Yellow
kubectl get service nua-backend-service -n nua-production

Write-Host ""
Write-Host "Deployment completed successfully!" -ForegroundColor Green
Write-Host "Run 'kubectl get service nua-backend-service -n nua-production' to get the external IP" -ForegroundColor Yellow
