"use client"

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { ThemeToggle } from "@/components/theme-toggle"
import { Shield, Video, AlertCircle, Database, ExternalLink, Play, CheckCircle } from 'lucide-react'

export default function HomePage() {
  const [accessCode, setAccessCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [setupMode, setSetupMode] = useState(false)
  const [setupLoading, setSetupLoading] = useState(false)
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!accessCode.trim()) {
      setError('Please enter an access code')
      return
    }

    setLoading(true)
    setError('')

    try {
      const { data, error } = await supabase
        .from('access_codes')
        .select('*')
        .eq('code', accessCode.trim().toUpperCase())
        .eq('active', true)
        .single()

      if (error) {
        if (
          error.message.includes('table') ||
          error.message.includes('access_codes') ||
          error.message.includes('schema cache')
        ) {
          setError('Database not set up. Please run the database setup first.')
          setSetupMode(true)
          return
        }

        if (error.code === 'PGRST116') {
          setError('Invalid access code. Please check your code and try again.')
        } else {
          setError(`Database connection error: ${error.message}`)
        }
        return
      }

      if (!data) {
        setError('Invalid access code. Please check your code and try again.')
        return
      }

      const userInfo = {
        id: data.id,
        code: data.code,
        role: data.role,
        email: data.assigned_to_email,
        loginTime: new Date().toISOString()
      }

      localStorage.setItem('editHubAccess', JSON.stringify(userInfo))

      if (data.role === 'client') {
        router.push('/client')
      } else {
        router.push(`/dashboard/${data.role}`)
      }

    } catch (err) {
      console.error('Unexpected error:', err)
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const runDatabaseSetup = async () => {
    setSetupLoading(true)
    setError('')

    try {
      // This setup is just a placeholder.
      // You can replace it with your custom logic or skip if not using auto-setup.
      throw new Error("Auto setup not available. Please use manual setup.")
    } catch (err) {
      console.error('Setup error:', err)
      setError(`Auto setup failed: ${err instanceof Error ? err.message : String(err)}. Please use manual setup instead.`)
    } finally {
      setSetupLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      {/* Enhanced Header */}
      <header className="border-b border-slate-200/80 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm shadow-sm">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 bg-gradient-to-br from-purple-600 to-blue-600 rounded-lg flex items-center justify-center shadow-md">
                <Video className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">THE EDIT HUB</h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium tracking-wide">BY UPSOCIAL</p>
              </div>
            </div>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Enhanced Main Content */}
      <main className="container mx-auto px-4 py-8 sm:py-12 md:py-16">
        <div className="max-w-md mx-auto">
          <Card className="shadow-xl border-0 bg-white/95 dark:bg-slate-800/95 backdrop-blur-sm overflow-hidden">
            <div className="bg-gradient-to-r from-purple-600 to-blue-600 h-1 w-full"></div>
            <CardHeader className="text-center space-y-4 px-8 pt-8 pb-6">
              <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-blue-600 rounded-full flex items-center justify-center mx-auto shadow-lg">
                <Shield className="h-7 w-7 text-white" />
              </div>
              <div className="space-y-1">
                <CardTitle className="text-2xl font-bold tracking-tight">Access Portal</CardTitle>
                <CardDescription className="text-slate-500 dark:text-slate-400">
                  Enter your unique access code below
                </CardDescription>
              </div>
            </CardHeader>

            <CardContent className="space-y-6 px-8 pb-8">
              {error && (
                <Alert variant="destructive" className="animate-fade-in">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription className="font-medium">{error}</AlertDescription>
                </Alert>
              )}

              {setupMode && (
                <Alert className="border-orange-200 bg-orange-50 dark:bg-orange-950/20 animate-fade-in">
                  <Database className="h-4 w-4 text-orange-600" />
                  <AlertDescription className="text-orange-800 dark:text-orange-200">
                    <div className="space-y-3">
                      <p className="font-medium">Database Setup Required</p>
                      <p className="text-sm">The database tables don't exist yet. Please use one of the options below:</p>
                      <div className="flex flex-col gap-2">
                        <Button
                          onClick={runDatabaseSetup}
                          disabled={setupLoading}
                          size="sm"
                          className="bg-green-600 hover:bg-green-700 shadow-sm"
                        >
                          {setupLoading ? (
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                          ) : (
                            <Play className="h-4 w-4 mr-2" />
                          )}
                          Auto Setup Database
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => router.push('/debug')} className="shadow-sm">
                          <Database className="h-4 w-4 mr-2" />
                          Manual Setup Guide
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => window.open('https://supabase.com/dashboard', '_blank')} className="hover:bg-orange-100 dark:hover:bg-orange-900/30">
                          <ExternalLink className="h-4 w-4 mr-2" />
                          Open Supabase Dashboard
                        </Button>
                      </div>
                    </div>
                  </AlertDescription>
                </Alert>
              )}

              {/* Enhanced Form */}
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="accessCode" className="text-slate-700 dark:text-slate-300 font-medium">
                    Access Code
                  </Label>
                  <Input
                    id="accessCode"
                    type="text"
                    placeholder="Enter your access code"
                    value={accessCode}
                    onChange={(e) => setAccessCode(e.target.value.toUpperCase())}
                    className="text-center font-mono text-lg tracking-wider h-12 border-slate-300 dark:border-slate-600 focus-visible:ring-2 focus-visible:ring-purple-500/50"
                    disabled={loading || setupLoading}
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 shadow-md hover:shadow-lg transition-all duration-200"
                  disabled={loading || setupLoading}
                  size="lg"
                >
                  {loading ? (
                    <div className="flex items-center">
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                      Validating...
                    </div>
                  ) : (
                    <span className="font-medium tracking-wide">Access System</span>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Enhanced Features Section */}
          <div className="mt-10 text-center">
            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4 tracking-tight">
              Platform Features
            </h3>
            <div className="grid grid-cols-1 gap-3 text-sm text-slate-600 dark:text-slate-400">
              {[
                "Secure video sharing and management",
                "Real-time feedback and collaboration",
                "Role-based access control",
                "Advanced analytics and tracking"
              ].map((text, index) => (
                <div 
                  key={index} 
                  className="flex items-center justify-center gap-2 bg-white/50 dark:bg-slate-800/50 p-3 rounded-lg border border-slate-200/80 dark:border-slate-700/50 shadow-sm hover:shadow-md transition-shadow duration-200"
                >
                  <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0" />
                  <span className="font-medium text-slate-700 dark:text-slate-300">{text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-12 py-6 border-t border-slate-200/80 dark:border-slate-700/30">
        <div className="container mx-auto px-4 text-center">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            © {new Date().getFullYear()} The Edit Hub by UpSocial. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  )
}
