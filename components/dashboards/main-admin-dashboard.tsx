"use client"

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Users, Video, Shield, Plus, Trash2, Edit, LogOut, AlertCircle, Save, X } from 'lucide-react'
import { Alert, AlertDescription } from "@/components/ui/alert"

interface MainAdminDashboardProps {
  userInfo: any
}

export default function MainAdminDashboard({ userInfo }: MainAdminDashboardProps) {
  const [stats, setStats] = useState({ groups: 0, videos: 0, clients: 0, admins: 0 })
  const [groups, setGroups] = useState<any[]>([])
  const [videos, setVideos] = useState<any[]>([])
  const [clients, setClients] = useState<any[]>([])
  const [accessCodes, setAccessCodes] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [editingItem, setEditingItem] = useState<any>(null)
  const [editingType, setEditingType] = useState<string>('')
  const router = useRouter()

  // Form states
  const [newGroup, setNewGroup] = useState('')
  const [newVideo, setNewVideo] = useState({
    name: '',
    description: '',
    iframe_link: '',
    download_link: '',
    group_id: '',
    expiration_date: ''
  })
  const [newClient, setNewClient] = useState({
    name: '',
    group_id: '',
    access_code: ''
  })
  const [newAccessCode, setNewAccessCode] = useState({
    code: '',
    role: 'client' as 'admin' | 'moderator' | 'editor' | 'client',
    email: ''
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      // Load all data
      const [groupsRes, videosRes, clientsRes, codesRes] = await Promise.all([
        supabase.from('groups').select('*').order('created_at', { ascending: false }),
        supabase.from('videos').select(`
          *,
          groups (group_name)
        `).order('created_at', { ascending: false }),
        supabase.from('clients').select(`
          *,
          groups (group_name)
        `).order('created_at', { ascending: false }),
        supabase.from('access_codes').select('*').order('created_at', { ascending: false })
      ])

      if (groupsRes.data) setGroups(groupsRes.data)
      if (videosRes.data) setVideos(videosRes.data)
      if (clientsRes.data) setClients(clientsRes.data)
      if (codesRes.data) setAccessCodes(codesRes.data)

      // Calculate stats
      setStats({
        groups: groupsRes.data?.length || 0,
        videos: videosRes.data?.length || 0,
        clients: clientsRes.data?.length || 0,
        admins: codesRes.data?.filter(c => ['admin', 'moderator'].includes(c.role)).length || 0
      })
    } catch (error) {
      console.error('Error loading data:', error)
      setError('Failed to load data. Please refresh the page.')
    } finally {
      setLoading(false)
    }
  }

  const clearMessages = () => {
    setError('')
    setSuccess('')
  }

  const handleLogout = () => {
    localStorage.removeItem('editHubAccess')
    router.push('/')
  }

  const startEdit = (item: any, type: string) => {
    setEditingItem({ ...item })
    setEditingType(type)
    clearMessages()
  }

  const cancelEdit = () => {
    setEditingItem(null)
    setEditingType('')
    clearMessages()
  }

  const saveEdit = async () => {
    if (!editingItem || !editingType) return
    clearMessages()

    try {
      let tableName = ''
      let idField = ''
      let updateData: any = {}

      switch (editingType) {
        case 'group':
          tableName = 'groups'
          idField = 'group_id'
          updateData = {
            group_name: editingItem.group_name,
            description: editingItem.description
          }
          break
        case 'video':
          tableName = 'videos'
          idField = 'video_id'
          updateData = {
            name: editingItem.name,
            description: editingItem.description,
            iframe_link: editingItem.iframe_link,
            download_link: editingItem.download_link,
            expiration_date: editingItem.expiration_date || null
          }
          break
        case 'client':
          tableName = 'clients'
          idField = 'client_id'
          updateData = {
            client_name: editingItem.client_name,
            client_email: editingItem.client_email,
            active: editingItem.active
          }
          break
        case 'access_code':
          tableName = 'access_codes'
          idField = 'id'
          updateData = {
            code: editingItem.code,
            role: editingItem.role,
            assigned_to_email: editingItem.assigned_to_email,
            active: editingItem.active
          }
          break
        default:
          setError('Invalid edit type')
          return
      }

      const { error } = await supabase
        .from(tableName)
        .update(updateData)
        .eq(idField, editingItem[idField])

      if (error) {
        setError('Failed to update: ' + error.message)
        return
      }

      setSuccess('Item updated successfully!')
      setEditingItem(null)
      setEditingType('')
      loadData()
    } catch (err) {
      setError('An unexpected error occurred while updating.')
    }
  }

  const createGroup = async () => {
    if (!newGroup.trim()) return
    clearMessages()

    try {
      const { error } = await supabase
        .from('groups')
        .insert({
          group_name: newGroup.trim(),
          created_by: userInfo.id
        })

      if (error) {
        setError('Failed to create group: ' + error.message)
        return
      }

      setSuccess('Group created successfully!')
      setNewGroup('')
      loadData()
    } catch (err) {
      setError('An unexpected error occurred while creating the group.')
    }
  }

  const createVideo = async () => {
    if (!newVideo.name.trim() || !newVideo.iframe_link.trim() || !newVideo.group_id) return
    clearMessages()

    try {
      const { error } = await supabase
        .from('videos')
        .insert({
          name: newVideo.name.trim(),
          description: newVideo.description.trim() || null,
          iframe_link: newVideo.iframe_link.trim(),
          download_link: newVideo.download_link.trim() || null,
          group_id: newVideo.group_id,
          expiration_date: newVideo.expiration_date || null,
          added_by: userInfo.id
        })

      if (error) {
        setError('Failed to create video: ' + error.message)
        return
      }

      setSuccess('Video added successfully!')
      setNewVideo({
        name: '',
        description: '',
        iframe_link: '',
        download_link: '',
        group_id: '',
        expiration_date: ''
      })
      loadData()
    } catch (err) {
      setError('An unexpected error occurred while adding the video.')
    }
  }

  const createClient = async () => {
    if (!newClient.name.trim() || !newClient.group_id || !newClient.access_code.trim()) return
    clearMessages()

    try {
      const { error } = await supabase
        .from('clients')
        .insert({
          client_name: newClient.name.trim(),
          group_id: newClient.group_id,
          access_code: newClient.access_code.trim()
        })

      if (error) {
        setError('Failed to create client: ' + error.message)
        return
      }

      setSuccess('Client added successfully!')
      setNewClient({
        name: '',
        group_id: '',
        access_code: ''
      })
      loadData()
    } catch (err) {
      setError('An unexpected error occurred while adding the client.')
    }
  }

  const createAccessCode = async () => {
    if (!newAccessCode.code.trim()) {
      setError('Please enter a code')
      return
    }
    clearMessages()

    try {
      // First check if code already exists
      const { data: existingCode } = await supabase
        .from('access_codes')
        .select('code')
        .eq('code', newAccessCode.code.trim())
        .single()

      if (existingCode) {
        setError('This code already exists. Please use a different code.')
        return
      }

      // Insert the new access code
      const { data, error } = await supabase
        .from('access_codes')
        .insert([{
          code: newAccessCode.code.trim(),
          role: newAccessCode.role,
          assigned_to_email: newAccessCode.email.trim() || null,
          active: true
        }])
        .select()

      if (error) {
        console.error('Supabase error:', error)
        setError('Failed to create access code: ' + error.message)
        return
      }

      setSuccess(`Access code "${newAccessCode.code}" created successfully!`)
      setNewAccessCode({
        code: '',
        role: 'client',
        email: ''
      })
      loadData()
    } catch (err) {
      console.error('Unexpected error:', err)
      setError('An unexpected error occurred while creating the access code.')
    }
  }

  const generateRandomCode = () => {
    const randomCode = Math.random().toString(36).substring(2, 12).toUpperCase()
    setNewAccessCode({...newAccessCode, code: randomCode})
  }

  const deleteItem = async (table: string, id: string, idField: string) => {
    clearMessages()
    
    try {
      const { error } = await supabase
        .from(table)
        .delete()
        .eq(idField, id)

      if (error) {
        setError('Failed to delete item: ' + error.message)
        return
      }

      setSuccess('Item deleted successfully!')
      loadData()
    } catch (err) {
      setError('An unexpected error occurred while deleting the item.')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Main Admin Dashboard</h1>
              <p className="text-sm text-slate-600">THE EDIT HUB - Complete Control Panel</p>
            </div>
            <Button variant="outline" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Error/Success Messages */}
        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {success && (
          <Alert className="mb-6 border-green-200 bg-green-50">
            <AlertCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800">{success}</AlertDescription>
          </Alert>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Groups</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.groups}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Videos</CardTitle>
              <Video className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.videos}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Clients</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.clients}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Admins & Mods</CardTitle>
              <Shield className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.admins}</div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="access" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="access">Access Codes</TabsTrigger>
            <TabsTrigger value="groups">Groups</TabsTrigger>
            <TabsTrigger value="videos">Videos</TabsTrigger>
            <TabsTrigger value="clients">Clients</TabsTrigger>
          </TabsList>

          {/* Access Codes Tab */}
          <TabsContent value="access">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Access Codes Management</CardTitle>
                    <CardDescription>Create and manage access codes for different roles</CardDescription>
                  </div>
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button>
                        <Plus className="h-4 w-4 mr-2" />
                        Create Code
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Create Access Code</DialogTitle>
                        <DialogDescription>
                          Generate a new access code for users
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="access-code">Access Code</Label>
                          <div className="flex gap-2">
                            <Input
                              id="access-code"
                              value={newAccessCode.code}
                              onChange={(e) => setNewAccessCode({...newAccessCode, code: e.target.value})}
                              placeholder="Enter unique code"
                            />
                            <Button
                              type="button"
                              variant="outline"
                              onClick={generateRandomCode}
                            >
                              Generate
                            </Button>
                          </div>
                        </div>
                        <div>
                          <Label htmlFor="access-role">Role</Label>
                          <Select value={newAccessCode.role} onValueChange={(value: any) => setNewAccessCode({...newAccessCode, role: value})}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="admin">Admin</SelectItem>
                              <SelectItem value="moderator">Moderator</SelectItem>
                              <SelectItem value="editor">Editor</SelectItem>
                              <SelectItem value="client">Client</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label htmlFor="access-email">Email (Optional)</Label>
                          <Input
                            id="access-email"
                            type="email"
                            value={newAccessCode.email}
                            onChange={(e) => setNewAccessCode({...newAccessCode, email: e.target.value})}
                            placeholder="user@example.com"
                          />
                        </div>
                        <Button onClick={createAccessCode} className="w-full">
                          Create Access Code
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Code</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {accessCodes.map((code) => (
                      <TableRow key={code.id}>
                        <TableCell className="font-mono">
                          {editingItem?.id === code.id && editingType === 'access_code' ? (
                            <Input
                              value={editingItem.code}
                              onChange={(e) => setEditingItem({...editingItem, code: e.target.value})}
                              className="w-32"
                            />
                          ) : (
                            code.code
                          )}
                        </TableCell>
                        <TableCell>
                          {editingItem?.id === code.id && editingType === 'access_code' ? (
                            <Select value={editingItem.role} onValueChange={(value) => setEditingItem({...editingItem, role: value})}>
                              <SelectTrigger className="w-32">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="admin">Admin</SelectItem>
                                <SelectItem value="moderator">Moderator</SelectItem>
                                <SelectItem value="editor">Editor</SelectItem>
                                <SelectItem value="client">Client</SelectItem>
                              </SelectContent>
                            </Select>
                          ) : (
                            <Badge variant={
                              code.role === 'main_admin' ? 'destructive' :
                              code.role === 'admin' ? 'default' :
                              code.role === 'moderator' ? 'secondary' : 'outline'
                            }>
                              {code.role.replace('_', ' ')}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          {editingItem?.id === code.id && editingType === 'access_code' ? (
                            <Input
                              value={editingItem.assigned_to_email || ''}
                              onChange={(e) => setEditingItem({...editingItem, assigned_to_email: e.target.value})}
                              className="w-48"
                              placeholder="email@example.com"
                            />
                          ) : (
                            code.assigned_to_email || '-'
                          )}
                        </TableCell>
                        <TableCell>
                          {editingItem?.id === code.id && editingType === 'access_code' ? (
                            <Select value={editingItem.active.toString()} onValueChange={(value) => setEditingItem({...editingItem, active: value === 'true'})}>
                              <SelectTrigger className="w-24">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="true">Active</SelectItem>
                                <SelectItem value="false">Inactive</SelectItem>
                              </SelectContent>
                            </Select>
                          ) : (
                            <Badge variant={code.active ? "secondary" : "destructive"}>
                              {code.active ? 'Active' : 'Inactive'}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            {editingItem?.id === code.id && editingType === 'access_code' ? (
                              <>
                                <Button size="sm" onClick={saveEdit}>
                                  <Save className="h-4 w-4" />
                                </Button>
                                <Button size="sm" variant="outline" onClick={cancelEdit}>
                                  <X className="h-4 w-4" />
                                </Button>
                              </>
                            ) : (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => startEdit(code, 'access_code')}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                {code.role !== 'main_admin' && (
                                  <Button
                                    variant="destructive"
                                    size="sm"
                                    onClick={() => deleteItem('access_codes', code.id, 'id')}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                )}
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Groups Tab */}
          <TabsContent value="groups">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Groups Management</CardTitle>
                    <CardDescription>Create and manage client groups</CardDescription>
                  </div>
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button>
                        <Plus className="h-4 w-4 mr-2" />
                        Add Group
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Create New Group</DialogTitle>
                        <DialogDescription>
                          Add a new group to organize your clients
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="group-name">Group Name</Label>
                          <Input
                            id="group-name"
                            value={newGroup}
                            onChange={(e) => setNewGroup(e.target.value)}
                            placeholder="Enter group name"
                          />
                        </div>
                        <Button onClick={createGroup} className="w-full">
                          Create Group
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Group Name</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {groups.map((group) => (
                      <TableRow key={group.group_id}>
                        <TableCell>
                          {editingItem?.group_id === group.group_id && editingType === 'group' ? (
                            <Input
                              value={editingItem.group_name}
                              onChange={(e) => setEditingItem({...editingItem, group_name: e.target.value})}
                              className="w-48"
                            />
                          ) : (
                            <span className="font-medium">{group.group_name}</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {editingItem?.group_id === group.group_id && editingType === 'group' ? (
                            <Input
                              value={editingItem.description || ''}
                              onChange={(e) => setEditingItem({...editingItem, description: e.target.value})}
                              className="w-64"
                              placeholder="Group description"
                            />
                          ) : (
                            group.description || '-'
                          )}
                        </TableCell>
                        <TableCell>{new Date(group.created_at).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            {editingItem?.group_id === group.group_id && editingType === 'group' ? (
                              <>
                                <Button size="sm" onClick={saveEdit}>
                                  <Save className="h-4 w-4" />
                                </Button>
                                <Button size="sm" variant="outline" onClick={cancelEdit}>
                                  <X className="h-4 w-4" />
                                </Button>
                              </>
                            ) : (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => startEdit(group, 'group')}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => deleteItem('groups', group.group_id, 'group_id')}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Videos Tab */}
          <TabsContent value="videos">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Videos Management</CardTitle>
                    <CardDescription>Upload and manage video content</CardDescription>
                  </div>
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button>
                        <Plus className="h-4 w-4 mr-2" />
                        Add Video
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl">
                      <DialogHeader>
                        <DialogTitle>Add New Video</DialogTitle>
                        <DialogDescription>
                          Add a video iframe link to a group
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="video-name">Video Name</Label>
                          <Input
                            id="video-name"
                            value={newVideo.name}
                            onChange={(e) => setNewVideo({...newVideo, name: e.target.value})}
                            placeholder="Enter video name"
                          />
                        </div>
                        <div>
                          <Label htmlFor="video-description">Description</Label>
                          <Textarea
                            id="video-description"
                            value={newVideo.description}
                            onChange={(e) => setNewVideo({...newVideo, description: e.target.value})}
                            placeholder="Enter video description"
                          />
                        </div>
                        <div>
                          <Label htmlFor="video-iframe">Iframe Link</Label>
                          <Input
                            id="video-iframe"
                            value={newVideo.iframe_link}
                            onChange={(e) => setNewVideo({...newVideo, iframe_link: e.target.value})}
                            placeholder="https://www.youtube.com/embed/..."
                          />
                        </div>
                        <div>
                          <Label htmlFor="video-download">Download Link (Optional)</Label>
                          <Input
                            id="video-download"
                            value={newVideo.download_link}
                            onChange={(e) => setNewVideo({...newVideo, download_link: e.target.value})}
                            placeholder="https://example.com/video.mp4"
                          />
                        </div>
                        <div>
                          <Label htmlFor="video-group">Group</Label>
                          <Select value={newVideo.group_id} onValueChange={(value) => setNewVideo({...newVideo, group_id: value})}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a group" />
                            </SelectTrigger>
                            <SelectContent>
                              {groups.map((group) => (
                                <SelectItem key={group.group_id} value={group.group_id}>
                                  {group.group_name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label htmlFor="video-expiry">Expiration Date (Optional)</Label>
                          <Input
                            id="video-expiry"
                            type="datetime-local"
                            value={newVideo.expiration_date}
                            onChange={(e) => setNewVideo({...newVideo, expiration_date: e.target.value})}
                          />
                        </div>
                        <Button onClick={createVideo} className="w-full">
                          Add Video
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Group</TableHead>
                      <TableHead>Download</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {videos.map((video) => (
                      <TableRow key={video.video_id}>
                        <TableCell>
                          {editingItem?.video_id === video.video_id && editingType === 'video' ? (
                            <Input
                              value={editingItem.name}
                              onChange={(e) => setEditingItem({...editingItem, name: e.target.value})}
                              className="w-48"
                            />
                          ) : (
                            <span className="font-medium">{video.name}</span>
                          )}
                        </TableCell>
                        <TableCell>{video.groups?.group_name}</TableCell>
                        <TableCell>
                          {video.download_link ? (
                            <Badge variant="secondary">Available</Badge>
                          ) : (
                            <Badge variant="outline">None</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          {video.expiration_date && new Date(video.expiration_date) <= new Date() ? (
                            <Badge variant="destructive">Expired</Badge>
                          ) : (
                            <Badge variant="secondary">Active</Badge>
                          )}
                        </TableCell>
                        <TableCell>{new Date(video.created_at).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            {editingItem?.video_id === video.video_id && editingType === 'video' ? (
                              <>
                                <Button size="sm" onClick={saveEdit}>
                                  <Save className="h-4 w-4" />
                                </Button>
                                <Button size="sm" variant="outline" onClick={cancelEdit}>
                                  <X className="h-4 w-4" />
                                </Button>
                              </>
                            ) : (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => startEdit(video, 'video')}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => deleteItem('videos', video.video_id, 'video_id')}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Clients Tab */}
          <TabsContent value="clients">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Clients Management</CardTitle>
                    <CardDescription>Manage client access and assignments</CardDescription>
                  </div>
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button>
                        <Plus className="h-4 w-4 mr-2" />
                        Add Client
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Add New Client</DialogTitle>
                        <DialogDescription>
                          Create a new client and assign to a group
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="client-name">Client Name</Label>
                          <Input
                            id="client-name"
                            value={newClient.name}
                            onChange={(e) => setNewClient({...newClient, name: e.target.value})}
                            placeholder="Enter client name"
                          />
                        </div>
                        <div>
                          <Label htmlFor="client-group">Group</Label>
                          <Select value={newClient.group_id} onValueChange={(value) => setNewClient({...newClient, group_id: value})}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a group" />
                            </SelectTrigger>
                            <SelectContent>
                              {groups.map((group) => (
                                <SelectItem key={group.group_id} value={group.group_id}>
                                  {group.group_name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label htmlFor="client-code">Access Code</Label>
                          <Select value={newClient.access_code} onValueChange={(value) => setNewClient({...newClient, access_code: value})}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select access code" />
                            </SelectTrigger>
                            <SelectContent>
                              {accessCodes.filter(code => code.role === 'client').map((code) => (
                                <SelectItem key={code.code} value={code.code}>
                                  {code.code}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <Button onClick={createClient} className="w-full">
                          Add Client
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Group</TableHead>
                      <TableHead>Access Code</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {clients.map((client) => (
                      <TableRow key={client.client_id}>
                        <TableCell>
                          {editingItem?.client_id === client.client_id && editingType === 'client' ? (
                            <Input
                              value={editingItem.client_name}
                              onChange={(e) => setEditingItem({...editingItem, client_name: e.target.value})}
                              className="w-48"
                            />
                          ) : (
                            <span className="font-medium">{client.client_name}</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {editingItem?.client_id === client.client_id && editingType === 'client' ? (
                            <Input
                              value={editingItem.client_email || ''}
                              onChange={(e) => setEditingItem({...editingItem, client_email: e.target.value})}
                              className="w-48"
                              placeholder="email@example.com"
                            />
                          ) : (
                            client.client_email || '-'
                          )}
                        </TableCell>
                        <TableCell>{client.groups?.group_name}</TableCell>
                        <TableCell>{client.access_code}</TableCell>
                        <TableCell>
                          {editingItem?.client_id === client.client_id && editingType === 'client' ? (
                            <Select value={editingItem.active.toString()} onValueChange={(value) => setEditingItem({...editingItem, active: value === 'true'})}>
                              <SelectTrigger className="w-24">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="true">Active</SelectItem>
                                <SelectItem value="false">Inactive</SelectItem>
                              </SelectContent>
                            </Select>
                          ) : (
                            <Badge variant={client.active ? "secondary" : "destructive"}>
                              {client.active ? 'Active' : 'Inactive'}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            {editingItem?.client_id === client.client_id && editingType === 'client' ? (
                              <>
                                <Button size="sm" onClick={saveEdit}>
                                  <Save className="h-4 w-4" />
                                </Button>
                                <Button size="sm" variant="outline" onClick={cancelEdit}>
                                  <X className="h-4 w-4" />
                                </Button>
                              </>
                            ) : (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => startEdit(client, 'client')}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => deleteItem('clients', client.client_id, 'client_id')}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}
