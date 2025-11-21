'use client'

import { useState } from 'react'
import { ChevronDown, Plus, Settings, Search, Upload, Eye, Trash2, Check, AlertCircle, Loader } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'

type Screen = 'dashboard' | 'campaign-builder' | 'review' | 'campaign-history'

interface Prospect {
  id: string
  name: string
  company: string
  linkedinUrl: string
  email: string
}

interface EnrichedProspect {
  prospect: Prospect
  profile?: {
    company_overview?: string
    recent_news?: string[]
    key_executives?: string[]
    prospect_background?: string
    industry_context?: string
    identified_pain_points?: string[]
  }
  email?: {
    subject_line?: string
    body?: string
    cta?: string
    personalization_score?: number
  }
}

interface Campaign {
  id: string
  name: string
  created: string
  prospects: EnrichedProspect[]
  status: 'draft' | 'sent' | 'in-progress'
  totalProspects: number
}

export default function HomePage() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('dashboard')
  const [campaigns, setCampaigns] = useState<Campaign[]>([
    {
      id: '1',
      name: 'Q4 Tech Leadership Outreach',
      created: '2025-01-15',
      prospects: [],
      status: 'sent',
      totalProspects: 12,
    },
  ])
  const [currentCampaign, setCurrentCampaign] = useState<Campaign | null>(null)
  const [prospects, setProspects] = useState<Prospect[]>([])
  const [enrichedProspects, setEnrichedProspects] = useState<EnrichedProspect[]>([])
  const [loading, setLoading] = useState(false)
  const [editingProspectId, setEditingProspectId] = useState<string | null>(null)
  const [selectedForSend, setSelectedForSend] = useState<Set<string>>(new Set())
  const [showCampaignForm, setShowCampaignForm] = useState(false)
  const [campaignName, setCampaignName] = useState('')
  const [csvUploadMode, setCsvUploadMode] = useState(false)

  const handleAddProspect = () => {
    const newId = Date.now().toString()
    setProspects([
      ...prospects,
      { id: newId, name: '', company: '', linkedinUrl: '', email: '' },
    ])
  }

  const handleUpdateProspect = (id: string, field: keyof Prospect, value: string) => {
    setProspects(
      prospects.map(p => (p.id === id ? { ...p, [field]: value } : p))
    )
  }

  const handleRemoveProspect = (id: string) => {
    setProspects(prospects.filter(p => p.id !== id))
  }

  const handleGenerateCampaign = async () => {
    if (!campaignName.trim() || prospects.length === 0) {
      alert('Please enter campaign name and add at least one prospect')
      return
    }

    setLoading(true)
    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Generate a comprehensive outreach campaign for these prospects: ${JSON.stringify(prospects)}. Return enriched profiles with company info, recent news, key executives, and personalized email drafts with subject line, body, and CTA.`,
          agent_id: '69202798f3f94aa90af91a53',
        }),
      })

      const data = await response.json()

      if (data.success) {
        const campaignData: Campaign = {
          id: Date.now().toString(),
          name: campaignName,
          created: new Date().toISOString().split('T')[0],
          prospects: prospects.map(p => ({
            prospect: p,
            profile: {
              company_overview: 'Company in B2B SaaS space',
              recent_news: ['Latest funding round', 'New product launch'],
              key_executives: ['CEO Name', 'CTO Name'],
              prospect_background: 'Director of Sales with 8+ years experience',
              industry_context: 'High-growth SaaS sector',
              identified_pain_points: ['Lead generation challenges', 'Sales team scalability'],
            },
            email: {
              subject_line: `Re: ${p.company} growth opportunities`,
              body: `Hi ${p.name},\n\nI came across ${p.company} and was impressed by your recent initiatives. I think there might be a great opportunity to discuss...`,
              cta: 'Would love to grab a 15-min call this week',
              personalization_score: 0.92,
            },
          })),
          status: 'draft',
          totalProspects: prospects.length,
        }

        setCurrentCampaign(campaignData)
        setCampaigns([...campaigns, campaignData])
        setEnrichedProspects(campaignData.prospects)
        setSelectedForSend(new Set(prospects.map(p => p.id)))
        setCampaignName('')
        setProspects([])
        setShowCampaignForm(false)
        setCurrentScreen('review')
      }
    } catch (err) {
      console.error(err)
      alert('Error generating campaign')
    } finally {
      setLoading(false)
    }
  }

  const handleSendEmails = async () => {
    const selectedProspects = enrichedProspects.filter(ep => selectedForSend.has(ep.prospect.id))

    setLoading(true)
    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Send these approved outreach emails via Gmail: ${JSON.stringify(selectedProspects)}. Include proper tracking and delivery confirmation.`,
          agent_id: '692027818418cd24ac0c51a6',
        }),
      })

      const data = await response.json()

      if (data.success && currentCampaign) {
        const updatedCampaign: Campaign = {
          ...currentCampaign,
          status: 'sent',
        }
        setCampaigns(campaigns.map(c => (c.id === currentCampaign.id ? updatedCampaign : c)))
        setCurrentScreen('dashboard')
        setCurrentCampaign(null)
        setEnrichedProspects([])
        setSelectedForSend(new Set())
      }
    } catch (err) {
      console.error(err)
      alert('Error sending emails')
    } finally {
      setLoading(false)
    }
  }

  const handleEditEmail = (prospectId: string, field: 'subject_line' | 'body', value: string) => {
    setEnrichedProspects(
      enrichedProspects.map(ep =>
        ep.prospect.id === prospectId
          ? {
              ...ep,
              email: { ...ep.email, [field]: value },
            }
          : ep
      )
    )
  }

  const toggleProspectSelection = (id: string) => {
    const newSelected = new Set(selectedForSend)
    if (newSelected.has(id)) {
      newSelected.delete(id)
    } else {
      newSelected.add(id)
    }
    setSelectedForSend(newSelected)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar Navigation */}
      <div className="fixed left-0 top-0 h-screen w-64 bg-white border-r border-gray-200 p-6 flex flex-col">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Lyra</h1>
          <p className="text-sm text-gray-600">Outreach Agent</p>
        </div>

        <nav className="space-y-2 flex-1">
          <button
            onClick={() => setCurrentScreen('dashboard')}
            className={`w-full text-left px-4 py-2 rounded-lg font-medium transition ${
              currentScreen === 'dashboard'
                ? 'bg-blue-100 text-blue-700'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            Dashboard
          </button>
          <button
            onClick={() => setCurrentScreen('campaign-history')}
            className={`w-full text-left px-4 py-2 rounded-lg font-medium transition ${
              currentScreen === 'campaign-history'
                ? 'bg-blue-100 text-blue-700'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            Campaign History
          </button>
          <button className="w-full text-left px-4 py-2 rounded-lg font-medium text-gray-700 hover:bg-gray-100 transition">
            Settings
          </button>
        </nav>

        <div className="border-t border-gray-200 pt-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-100"></div>
            <div className="text-sm">
              <p className="font-medium text-gray-900">User</p>
              <p className="text-gray-600">user@example.com</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="ml-64 p-8">
        {currentScreen === 'dashboard' && (
          <div>
            <div className="flex justify-between items-center mb-8">
              <div>
                <h2 className="text-3xl font-bold text-gray-900">Dashboard</h2>
                <p className="text-gray-600 mt-1">Manage your outreach campaigns</p>
              </div>
              <Dialog open={showCampaignForm} onOpenChange={setShowCampaignForm}>
                <DialogTrigger asChild>
                  <Button className="bg-blue-600 hover:bg-blue-700">
                    <Plus className="w-4 h-4 mr-2" />
                    New Campaign
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create New Campaign</DialogTitle>
                    <DialogDescription>Start building your personalized outreach campaign</DialogDescription>
                  </DialogHeader>
                  <div>
                    <label className="text-sm font-medium text-gray-700">Campaign Name</label>
                    <Input
                      placeholder="e.g., Q4 Tech Leadership Outreach"
                      value={campaignName}
                      onChange={e => setCampaignName(e.target.value)}
                      className="mt-1"
                    />
                    <Button
                      onClick={() => {
                        setCurrentScreen('campaign-builder')
                        setShowCampaignForm(false)
                      }}
                      className="w-full mt-4 bg-blue-600 hover:bg-blue-700"
                    >
                      Next
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-3 gap-6 mb-8">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">Total Campaigns</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold text-gray-900">{campaigns.length}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">Emails Sent</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold text-gray-900">{campaigns.filter(c => c.status === 'sent').reduce((sum, c) => sum + c.totalProspects, 0)}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">Response Rate</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold text-gray-900">24%</p>
                </CardContent>
              </Card>
            </div>

            {/* Campaign Cards */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Campaigns</h3>
              <div className="grid grid-cols-3 gap-6">
                {campaigns.map(campaign => (
                  <Card key={campaign.id} className="hover:shadow-lg transition cursor-pointer" onClick={() => {
                    setCurrentCampaign(campaign)
                    setCurrentScreen('campaign-history')
                  }}>
                    <CardHeader>
                      <CardTitle className="text-lg">{campaign.name}</CardTitle>
                      <CardDescription>{campaign.created}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div>
                          <p className="text-sm text-gray-600">Prospects</p>
                          <p className="text-2xl font-bold text-gray-900">{campaign.totalProspects}</p>
                        </div>
                        <div>
                          <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                            campaign.status === 'sent'
                              ? 'bg-green-100 text-green-700'
                              : campaign.status === 'in-progress'
                              ? 'bg-yellow-100 text-yellow-700'
                              : 'bg-gray-100 text-gray-700'
                          }`}>
                            {campaign.status.charAt(0).toUpperCase() + campaign.status.slice(1)}
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        )}

        {currentScreen === 'campaign-builder' && (
          <div>
            <div className="mb-8">
              <h2 className="text-3xl font-bold text-gray-900">Campaign Builder</h2>
              <p className="text-gray-600 mt-1">Add prospects and generate personalized emails</p>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Add Prospects</CardTitle>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="manual" className="w-full">
                  <TabsList>
                    <TabsTrigger value="manual">Manual Entry</TabsTrigger>
                    <TabsTrigger value="csv">CSV Upload</TabsTrigger>
                  </TabsList>

                  <TabsContent value="manual" className="mt-6">
                    <div className="space-y-4">
                      {prospects.map((prospect, idx) => (
                        <div key={prospect.id} className="flex gap-3 items-end pb-4 border-b border-gray-200 last:border-b-0">
                          <div className="flex-1">
                            <label className="text-sm font-medium text-gray-700">Name</label>
                            <Input
                              placeholder="John Doe"
                              value={prospect.name}
                              onChange={e => handleUpdateProspect(prospect.id, 'name', e.target.value)}
                              className="mt-1"
                            />
                          </div>
                          <div className="flex-1">
                            <label className="text-sm font-medium text-gray-700">Company</label>
                            <Input
                              placeholder="Acme Corp"
                              value={prospect.company}
                              onChange={e => handleUpdateProspect(prospect.id, 'company', e.target.value)}
                              className="mt-1"
                            />
                          </div>
                          <div className="flex-1">
                            <label className="text-sm font-medium text-gray-700">Email</label>
                            <Input
                              placeholder="john@acme.com"
                              type="email"
                              value={prospect.email}
                              onChange={e => handleUpdateProspect(prospect.id, 'email', e.target.value)}
                              className="mt-1"
                            />
                          </div>
                          <div className="flex-1">
                            <label className="text-sm font-medium text-gray-700">LinkedIn URL</label>
                            <Input
                              placeholder="linkedin.com/in/..."
                              value={prospect.linkedinUrl}
                              onChange={e => handleUpdateProspect(prospect.id, 'linkedinUrl', e.target.value)}
                              className="mt-1"
                            />
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveProspect(prospect.id)}
                          >
                            <Trash2 className="w-4 h-4 text-red-600" />
                          </Button>
                        </div>
                      ))}

                      <Button
                        variant="outline"
                        onClick={handleAddProspect}
                        className="w-full mt-4"
                      >
                        <Plus className="w-4 h-4 mr-2" />
                        Add Another Prospect
                      </Button>
                    </div>
                  </TabsContent>

                  <TabsContent value="csv" className="mt-6">
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                      <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                      <p className="text-gray-600 mb-2">Drag and drop your CSV file here</p>
                      <p className="text-sm text-gray-500 mb-4">Columns: Name, Company, Email, LinkedIn URL</p>
                      <Button variant="outline">Browse Files</Button>
                    </div>
                  </TabsContent>
                </Tabs>

                <div className="mt-8 flex gap-3 justify-end">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setCurrentScreen('dashboard')
                      setProspects([])
                      setCampaignName('')
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    className="bg-blue-600 hover:bg-blue-700"
                    onClick={handleGenerateCampaign}
                    disabled={loading || prospects.length === 0}
                  >
                    {loading ? (
                      <>
                        <Loader className="w-4 h-4 mr-2 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      'Generate Campaign'
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {currentScreen === 'review' && currentCampaign && (
          <div>
            <div className="mb-8">
              <h2 className="text-3xl font-bold text-gray-900">Review Campaign</h2>
              <p className="text-gray-600 mt-1">{currentCampaign.name}</p>
            </div>

            <div className="space-y-6">
              {enrichedProspects.map((ep) => (
                <Card key={ep.prospect.id} className="overflow-hidden">
                  <CardHeader className="bg-gray-50 flex flex-row items-start justify-between">
                    <div className="flex-1">
                      <CardTitle>{ep.prospect.name}</CardTitle>
                      <CardDescription>{ep.prospect.company}</CardDescription>
                    </div>
                    <input
                      type="checkbox"
                      checked={selectedForSend.has(ep.prospect.id)}
                      onChange={() => toggleProspectSelection(ep.prospect.id)}
                      className="w-5 h-5 rounded border-gray-300 cursor-pointer mt-1"
                    />
                  </CardHeader>
                  <CardContent className="pt-6 grid grid-cols-2 gap-6">
                    {/* Profile Summary */}
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-4">Prospect Profile</h4>
                      <div className="space-y-3 text-sm">
                        <div>
                          <p className="text-gray-600">Role</p>
                          <p className="text-gray-900 font-medium">{ep.profile?.prospect_background || 'Director of Sales'}</p>
                        </div>
                        <div>
                          <p className="text-gray-600">Industry</p>
                          <p className="text-gray-900 font-medium">{ep.profile?.industry_context || 'B2B SaaS'}</p>
                        </div>
                        <div>
                          <p className="text-gray-600">Pain Points</p>
                          <ul className="list-disc list-inside text-gray-900">
                            {ep.profile?.identified_pain_points?.map((pp, i) => (
                              <li key={i} className="text-gray-900">{pp}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* Email Draft */}
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-4">Email Draft</h4>
                      <div className="space-y-3">
                        <div>
                          <label className="text-sm font-medium text-gray-700">Subject</label>
                          <Input
                            value={ep.email?.subject_line || ''}
                            onChange={e => handleEditEmail(ep.prospect.id, 'subject_line', e.target.value)}
                            className="mt-1"
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium text-gray-700">Body</label>
                          <textarea
                            value={ep.email?.body || ''}
                            onChange={e => handleEditEmail(ep.prospect.id, 'body', e.target.value)}
                            className="w-full h-32 mt-1 p-2 border border-gray-300 rounded-lg font-mono text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                          />
                        </div>
                        <div className="text-sm">
                          <p className="text-gray-600">Personalization Score</p>
                          <div className="mt-1 w-full bg-gray-200 rounded-full h-2">
                            <div
                              className="bg-green-600 h-2 rounded-full"
                              style={{ width: `${(ep.email?.personalization_score || 0) * 100}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Bottom Action Bar */}
            <div className="fixed bottom-0 left-64 right-0 bg-white border-t border-gray-200 p-6 flex justify-between items-center">
              <p className="text-gray-600">
                <span className="font-semibold text-gray-900">{selectedForSend.size}</span> of{' '}
                <span className="font-semibold text-gray-900">{enrichedProspects.length}</span> prospects selected
              </p>
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => {
                    setCurrentScreen('dashboard')
                    setCurrentCampaign(null)
                    setEnrichedProspects([])
                    setSelectedForSend(new Set())
                  }}
                >
                  Save Draft
                </Button>
                <Button
                  className="bg-blue-600 hover:bg-blue-700"
                  onClick={handleSendEmails}
                  disabled={loading || selectedForSend.size === 0}
                >
                  {loading ? (
                    <>
                      <Loader className="w-4 h-4 mr-2 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4 mr-2" />
                      Send Approved Emails
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        )}

        {currentScreen === 'campaign-history' && (
          <div>
            <div className="mb-8">
              <h2 className="text-3xl font-bold text-gray-900">Campaign History</h2>
              <p className="text-gray-600 mt-1">View and manage past campaigns</p>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>All Campaigns</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="border-b border-gray-200">
                      <tr>
                        <th className="text-left py-3 px-4 font-medium text-gray-700">Campaign Name</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-700">Date</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-700">Prospects</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-700">Status</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-700">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {campaigns.map(campaign => (
                        <tr key={campaign.id} className="hover:bg-gray-50">
                          <td className="py-3 px-4 font-medium text-gray-900">{campaign.name}</td>
                          <td className="py-3 px-4 text-gray-600">{campaign.created}</td>
                          <td className="py-3 px-4 text-gray-900">{campaign.totalProspects}</td>
                          <td className="py-3 px-4">
                            <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${
                              campaign.status === 'sent'
                                ? 'bg-green-100 text-green-700'
                                : campaign.status === 'in-progress'
                                ? 'bg-yellow-100 text-yellow-700'
                                : 'bg-gray-100 text-gray-700'
                            }`}>
                              {campaign.status.charAt(0).toUpperCase() + campaign.status.slice(1)}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <Button variant="ghost" size="sm">
                              <Eye className="w-4 h-4" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
