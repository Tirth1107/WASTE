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
import { Users, Video, Plus, LogOut, Edit, Save, X, Trash2 } from 'lucide-react'

interface AdminDashboardProps {
  userInfo: any
}

export default function AdminDashboard({ userInfo }: AdminDashboardProps) {
  const [stats, setStats] = useState({ groups: 0, videos: 0, clients: 0 })
  const [groups, setGroups] = useState<any[]>([])
  const [videos, setVideos] = useState<any[]>([])
  const [clients, setClients] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [editingItem, setEditingItem] = useState<any>(null)
  const [editingType, setEditingType] = useState<string>('')
  const router = useRouter()

  // Form states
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

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const [groupsRes, videosRes, clientsRes] = await Promise.all([
        supabase.from('groups').select('*').order('created_at', { ascending: false }),
        supabase.from('videos').select(`
          *,
          groups (group_name)
        `).order('created_at', { ascending: false }),
        supabase.from('clients').select(`
          *,
          groups (group_name)
        `).order('created_at', { ascending: false })
      ])

      if (groupsRes.data) setGroups(groupsRes.data)
      if (videosRes.data) setVideos(videosRes.data)
      if (clientsRes.data) setClients(clientsRes.data)

      setStats({
        groups: groupsRes.data?.length || 0,
        videos: videosRes.data?.length || 0,
        clients: clientsRes.data?.length || 0
      })
    } catch (error) {
      console.error('Error loading data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('editHubAccess')
    router.push('/')
  }

  const startEdit = (item: any, type: string) => {
    setEditingItem({ ...item })
    setEditingType(type)
  }

  const cancelEdit = () => {
    setEditingItem(null)
    setEditingType('')
  }

  const saveEdit = async () => {
    if (!editingItem || !editingType) return

    try {
      let tableName = ''
      let idField = ''
      let updateData: any = {}

      switch (editingType) {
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
        default:
          return
      }

      const { error } = await supabase
        .from(tableName)
        .update(updateData)
        .eq(idField, editingItem[idField])

      if (!error) {
        setEditingItem(null)
        setEditingType('')
        loadData()
      }
    } catch (err) {
      console.error('Error updating:', err)
    }
  }

  const createVideo = async () => {
    if (!newVideo.name.trim() || !newVideo.iframe_link.trim() || !newVideo.group_id) return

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

    if (!error) {
      setNewVideo({
        name: '',
        description: '',
        iframe_link: '',
        download_link: '',
        group_id: '',
        expiration_date: ''
      })
      loadData()
    }
  }

  const assignClient = async () => {
    if (!newClient.name.trim() || !newClient.group_id || !newClient.access_code.trim()) return

    const { error } = await supabase
      .from('clients')
      .insert({
        client_name: newClient.name.trim(),
        group_id: newClient.group_id,
        access_code: newClient.access_code.trim()
      })

    if (!error) {
      setNewClient({
        name: '',
        group_id: '',
        access_code: ''
      })
      loadData()
    }
  }

  const deleteItem = async (table: string, id: string, idField: string) => {
    const { error } = await supabase
      .from(table)
      .delete()
      .eq(idField, id)

    if (!error) {
      loadData()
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
              <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
              <p className="text-sm text-slate-600">THE EDIT HUB - Video & Client Management</p>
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
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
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
        </div>

        {/* Tabs */}
        <Tabs defaultValue="videos" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="videos">Videos</TabsTrigger>
            <TabsTrigger value="clients">Clients</TabsTrigger>
          </TabsList>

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
                    <CardTitle>Client Assignment</CardTitle>
                    <CardDescription>Assign clients to groups</CardDescription>
                  </div>
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button>
                        <Plus className="h-4 w-4 mr-2" />
                        Assign Client
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Assign Client to Group</DialogTitle>
                        <DialogDescription>
                          Assign a client to a specific group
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
                          <Input
                            id="client-code"
                            value={newClient.access_code}
                            onChange={(e) => setNewClient({...newClient, access_code: e.target.value})}
                            placeholder="Enter client access code"
                          />
                        </div>
                        <Button onClick={assignClient} className="w-full">
                          Assign Client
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
                        <TableCell className="font-mono">{client.access_code}</TableCell>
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
