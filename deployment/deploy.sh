#!/bin/bash

echo "Starting NUA Backend Deployment to Azure Kubernetes Service"
echo "============================================================"

echo "Step 1: Creating namespace..."
kubectl apply -f namespace.yaml

echo "Step 2: Creating secrets..."
kubectl apply -f secrets.yaml -n nua-production

echo "Step 3: Creating configmap..."
kubectl apply -f configmap.yaml -n nua-production

echo "Step 4: Deploying backend application..."
kubectl apply -f deployment.yaml -n nua-production

echo "Step 5: Creating service..."
kubectl apply -f service.yaml -n nua-production

echo "Step 6: Setting up autoscaling..."
kubectl apply -f hpa.yaml -n nua-production

echo "Step 7: Creating pod disruption budget..."
kubectl apply -f pdb.yaml -n nua-production

echo ""
echo "Deployment complete! Waiting for pods to be ready..."
kubectl wait --for=condition=ready pod -l app=nua-backend -n nua-production --timeout=300s

echo ""
echo "Deployment Status:"
kubectl get all -n nua-production

echo ""
echo "Getting service external IP (this may take a few minutes)..."
kubectl get service nua-backend-service -n nua-production

echo ""
echo "Deployment completed successfully!"
echo "Run 'kubectl get service nua-backend-service -n nua-production' to get the external IP"
