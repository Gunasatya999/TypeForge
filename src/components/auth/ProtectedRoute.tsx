import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks'
import { Container, Skeleton } from '../ui'

export interface ProtectedRouteProps {
  children: React.ReactNode
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <Container size="md" className="py-24 space-y-6 animate-pulse">
        <Skeleton variant="rectangular" className="h-10 w-48 rounded-xl" />
        <Skeleton variant="rectangular" className="h-64 w-full rounded-2xl" />
      </Container>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return <>{children}</>
}
