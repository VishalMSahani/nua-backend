# NUA Backend Azure Kubernetes Deployment

This folder contains all Kubernetes manifests for deploying the NUA backend to Azure Kubernetes Service (AKS).

## Files Overview

- **namespace.yaml** - Creates isolated namespace for production environment
- **secrets.yaml** - Stores sensitive environment variables (MongoDB, JWT, R2 credentials)
- **configmap.yaml** - Stores non-sensitive configuration
- **deployment.yaml** - Main application deployment with 2 replicas
- **service.yaml** - LoadBalancer service exposing backend on port 80
- **hpa.yaml** - Horizontal Pod Autoscaler (scales 1-5 pods based on CPU/memory)
- **pdb.yaml** - Pod Disruption Budget (ensures at least 1 pod always running)
- **deploy.sh** - Bash script for automated deployment
- **deploy.ps1** - PowerShell script for automated deployment on Windows

## Prerequisites

1. Azure CLI installed and logged in
2. kubectl installed and configured
3. AKS cluster created and connected
4. Azure Container Registry with nua-backend image
5. Docker image built and pushed to ACR

## Quick Start Deployment

### Windows (PowerShell)

```powershell
cd deployment
.\deploy.ps1
```

### Linux/Mac (Bash)

```bash
cd deployment
chmod +x deploy.sh
./deploy.sh
```

## Manual Deployment Steps

### Step 1: Update Secrets

Edit `secrets.yaml` and replace placeholder values with your actual credentials:

```yaml
MONGODB_URI: "your-actual-mongodb-uri"
JWT_SECRET: "your-actual-jwt-secret"
R2_ACCESS_KEY_ID: "your-actual-r2-key"
R2_SECRET_ACCESS_KEY: "your-actual-r2-secret"
R2_BUCKET_NAME: "your-actual-bucket-name"
R2_ENDPOINT: "your-actual-r2-endpoint"
```

### Step 2: Update Deployment Image

Edit `deployment.yaml` and update the image name:

```yaml
image: your-acr-name.azurecr.io/nua-backend:latest
```

### Step 3: Deploy to Kubernetes

```bash
kubectl apply -f namespace.yaml
kubectl apply -f secrets.yaml -n nua-production
kubectl apply -f configmap.yaml -n nua-production
kubectl apply -f deployment.yaml -n nua-production
kubectl apply -f service.yaml -n nua-production
kubectl apply -f hpa.yaml -n nua-production
kubectl apply -f pdb.yaml -n nua-production
```

### Step 4: Verify Deployment

Check deployment status:
```bash
kubectl get all -n nua-production
```

Check pods are running:
```bash
kubectl get pods -n nua-production
```

Get external IP (may take 2-5 minutes):
```bash
kubectl get service nua-backend-service -n nua-production
```

View pod logs:
```bash
kubectl logs -l app=nua-backend -n nua-production
```

## Configuration Details

### Autoscaling
- **Minimum replicas**: 1
- **Maximum replicas**: 5
- **CPU threshold**: 80%
- **Memory threshold**: 80%

### Resource Limits
- **CPU Request**: 250m (0.25 cores)
- **CPU Limit**: 500m (0.5 cores)
- **Memory Request**: 256Mi
- **Memory Limit**: 512Mi

### Health Checks
- **Liveness Probe**: Checks if pod is alive (restarts if failing)
- **Readiness Probe**: Checks if pod can accept traffic
- **Startup Probe**: Gives pod time to start before health checks

All probes check `/api/health` endpoint on port 3001

### Service Configuration
- **Type**: LoadBalancer (provides external IP)
- **External Port**: 80
- **Internal Port**: 3001

## Monitoring Commands

View all resources:
```bash
kubectl get all -n nua-production
```

Watch pods status:
```bash
kubectl get pods -n nua-production -w
```

View logs (all pods):
```bash
kubectl logs -l app=nua-backend -n nua-production --tail=100 -f
```

View logs (specific pod):
```bash
kubectl logs pod-name -n nua-production
```

Describe deployment:
```bash
kubectl describe deployment nua-backend -n nua-production
```

Check autoscaler status:
```bash
kubectl get hpa -n nua-production
```

View events:
```bash
kubectl get events -n nua-production --sort-by='.lastTimestamp'
```

## Scaling Operations

Manual scaling:
```bash
kubectl scale deployment nua-backend --replicas=3 -n nua-production
```

Check current replicas:
```bash
kubectl get deployment nua-backend -n nua-production
```

## Updating Application

Build and push new image:
```bash
docker build -t nuaregistry.azurecr.io/nua-backend:v2 .
docker push nuaregistry.azurecr.io/nua-backend:v2
```

Update deployment:
```bash
kubectl set image deployment/nua-backend nua-backend=nuaregistry.azurecr.io/nua-backend:v2 -n nua-production
```

Check rollout status:
```bash
kubectl rollout status deployment/nua-backend -n nua-production
```

Rollback if needed:
```bash
kubectl rollout undo deployment/nua-backend -n nua-production
```

## Troubleshooting

### Pods not starting

Check pod status:
```bash
kubectl describe pod pod-name -n nua-production
```

Check logs:
```bash
kubectl logs pod-name -n nua-production
```

### ImagePullBackOff error

Verify ACR connection:
```bash
az aks check-acr --resource-group nua-resources --name nua-cluster --acr nuaregistry.azurecr.io
```

### CrashLoopBackOff error

Usually environment variable or database connection issue:
```bash
kubectl logs pod-name -n nua-production
kubectl exec -it pod-name -n nua-production -- env
```

### Service has no external IP

Wait 5-10 minutes, then check:
```bash
kubectl describe service nua-backend-service -n nua-production
```

## Cleanup

Delete all resources:
```bash
kubectl delete namespace nua-production
```

Or delete individually:
```bash
kubectl delete -f pdb.yaml -n nua-production
kubectl delete -f hpa.yaml -n nua-production
kubectl delete -f service.yaml -n nua-production
kubectl delete -f deployment.yaml -n nua-production
kubectl delete -f configmap.yaml -n nua-production
kubectl delete -f secrets.yaml -n nua-production
kubectl delete -f namespace.yaml
```

## Security Notes

1. Never commit `secrets.yaml` with real credentials to Git
2. Use Azure Key Vault for production secrets
3. Rotate secrets regularly
4. Enable network policies for pod communication
5. Use RBAC for access control

## Production Recommendations

1. Use separate namespaces for dev/staging/production
2. Implement CI/CD pipeline for automated deployments
3. Set up Azure Monitor for logging and metrics
4. Configure backup and disaster recovery
5. Use managed identity instead of secrets
6. Enable pod security policies
7. Configure network policies
8. Set up ingress controller for HTTPS
9. Use Azure Application Gateway for advanced routing
10. Implement rate limiting and DDoS protection
