import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Calendar, FileText, AlertCircle, CheckCircle2, Sparkles } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiClient } from '@/lib/api';
import { cn } from '@/lib/utils';

interface ValidationErrors {
  achievements?: string;
  challenges?: string;
  nextWeekPlan?: string;
  blockerSeverity?: string;
}

export default function WSRForm() {
  const [achievements, setAchievements] = useState('');
  const [challenges, setChallenges] = useState('');
  const [nextWeekPlan, setNextWeekPlan] = useState('');
  const [blockers, setBlockers] = useState('');
  const [blockerSeverity, setBlockerSeverity] = useState<string>('');
  const [notes, setNotes] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [validationErrors, setValidationErrors] = useState<ValidationErrors>({});
  const [isValid, setIsValid] = useState(false);

  const { user } = useAuth();
  const { resolvedTheme } = useTheme();
  const navigate = useNavigate();
  const { toast } = useToast();

  // Admin/HR redirect


  // Calculate current week
  const now = new Date();
  const dayOfWeek = now.getDay();
  const diff = now.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
  const weekStart = new Date(now.setDate(diff));
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);

  const weekRange = `${weekStart.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })} - ${weekEnd.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })}`;

  // Real-time validation
  useEffect(() => {
    validateForm();
  }, [achievements, challenges, nextWeekPlan, blockers, blockerSeverity]);

  const validateForm = () => {
    const errors: ValidationErrors = {};

    // Validate achievements
    if (!achievements.trim()) {
      errors.achievements = 'Achievements are required';
    } else if (achievements.trim().length < 20) {
      errors.achievements = 'Achievements must be at least 20 characters';
    } else if (['n/a', 'na', 'none', 'nil', '-', 'tbd', 'tba'].includes(achievements.trim().toLowerCase())) {
      errors.achievements = 'Achievements cannot be N/A or placeholder text';
    }

    // Validate challenges
    if (!challenges.trim()) {
      errors.challenges = 'Challenges are required';
    } else if (challenges.trim().length < 10) {
      errors.challenges = 'Challenges must be at least 10 characters';
    } else if (['n/a', 'na', 'none', 'nil', '-', 'tbd', 'tba'].includes(challenges.trim().toLowerCase())) {
      errors.challenges = 'Challenges cannot be N/A or placeholder text';
    }

    // Validate next week plan
    if (!nextWeekPlan.trim()) {
      errors.nextWeekPlan = 'Next week plan is required';
    } else if (nextWeekPlan.trim().length < 20) {
      errors.nextWeekPlan = 'Next week plan must be at least 20 characters';
    } else if (['n/a', 'na', 'none', 'nil', '-', 'tbd', 'tba'].includes(nextWeekPlan.trim().toLowerCase())) {
      errors.nextWeekPlan = 'Next week plan cannot be N/A or placeholder text';
    }

    // Validate blocker severity if blockers exist
    if (blockers.trim().length > 0 && !blockerSeverity) {
      errors.blockerSeverity = 'Blocker severity is required when blockers are specified';
    }

    setValidationErrors(errors);
    setIsValid(Object.keys(errors).length === 0);
  };

  const handleGenerateFromDSRs = async () => {
    setIsGenerating(true);
    try {
      // This would call a backend endpoint to generate WSR from DSRs
      // For now, show a message
      toast({
        title: 'Feature Coming Soon',
        description: 'Auto-generation from DSRs will be available soon',
      });
    } catch (error: any) {
      toast({
        title: 'Generation Failed',
        description: error.message || 'Failed to generate WSR from DSRs',
        variant: 'destructive',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isValid) {
      toast({
        title: 'Validation Error',
        description: 'Please fix all validation errors before submitting',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        achievements: achievements.trim(),
        challenges: challenges.trim(),
        nextWeekPlan: nextWeekPlan.trim(),
        blockers: blockers.trim() || undefined,
        blockerSeverity: blockerSeverity || undefined,
        notes: notes.trim() || undefined,
      };

      const response = await apiClient.post<{ success: boolean }>('/wsr', { payload });

      if (response.success) {
        toast({
          title: 'Success!',
          description: 'Your WSR has been submitted successfully',
        });
        navigate('/wsr');
      }
    } catch (error: any) {
      toast({
        title: 'Submission Failed',
        description: error.message || 'Failed to submit WSR. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };



  return (
    <div className={cn(
      "container max-w-5xl py-8 space-y-6",
      resolvedTheme === 'dark' ? "text-slate-100" : "text-slate-900"
    )}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className={cn(
            "text-3xl font-bold",
            resolvedTheme === 'dark' ? "text-slate-100" : "text-slate-900"
          )}>Submit Weekly Status Report</h1>
          <p className={cn(
            "mt-2",
            resolvedTheme === 'dark' ? "text-slate-400" : "text-slate-600"
          )}>
            Share your weekly progress, challenges, and plans
          </p>
        </div>
        <Button
          variant="outline"
          onClick={handleGenerateFromDSRs}
          disabled={isGenerating}
          className={cn(
            resolvedTheme === 'dark'
              ? "border-slate-700 text-slate-300 hover:bg-slate-800"
              : "border-slate-300 text-slate-700 hover:bg-slate-100"
          )}
        >
          {isGenerating ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Sparkles className="mr-2 h-4 w-4" />
              Generate from DSRs
            </>
          )}
        </Button>
      </div>

      {/* Validation Summary */}
      {Object.keys(validationErrors).length > 0 && (
        <Alert variant="destructive" className={cn(
          resolvedTheme === 'dark'
            ? "border-red-500/50 bg-red-500/10"
            : "border-red-300 bg-red-50"
        )}>
          <AlertCircle className={cn(
            "h-4 w-4",
            resolvedTheme === 'dark' ? "text-red-400" : "text-red-600"
          )} />
          <AlertDescription className={cn(
            resolvedTheme === 'dark' ? "text-red-300" : "text-red-700"
          )}>
            <strong>Please fix the following errors:</strong>
            <ul className="list-disc list-inside mt-2 space-y-1">
              {Object.values(validationErrors).map((error, index) => (
                <li key={index}>{error}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {isValid && (
        <Alert className={cn(
          resolvedTheme === 'dark'
            ? "border-green-500/50 bg-green-500/10"
            : "border-green-300 bg-green-50"
        )}>
          <CheckCircle2 className={cn(
            "h-4 w-4",
            resolvedTheme === 'dark' ? "text-green-400" : "text-green-600"
          )} />
          <AlertDescription className={cn(
            resolvedTheme === 'dark' ? "text-green-300" : "text-green-700"
          )}>
            All validations passed! You can submit your WSR.
          </AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Week Info Card */}
        <Card className={cn(
          resolvedTheme === 'dark'
            ? "bg-slate-900/50 border-slate-800"
            : "bg-white border-slate-200"
        )}>
          <CardHeader>
            <CardTitle className={cn(
              "flex items-center gap-2",
              resolvedTheme === 'dark' ? "text-slate-100" : "text-slate-900"
            )}>
              <Calendar className="h-5 w-5" />
              Weekly Status Report
            </CardTitle>
            <CardDescription className={cn(
              resolvedTheme === 'dark' ? "text-slate-400" : "text-slate-600"
            )}>Week: {weekRange}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className={cn(
              "rounded-lg p-4",
              resolvedTheme === 'dark'
                ? "bg-slate-800/50"
                : "bg-slate-50"
            )}>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className={cn(
                    resolvedTheme === 'dark' ? "text-slate-400" : "text-slate-600"
                  )}>Employee:</span>
                  <p className={cn(
                    "font-medium",
                    resolvedTheme === 'dark' ? "text-slate-200" : "text-slate-900"
                  )}>{user?.name}</p>
                </div>
                <div>
                  <span className={cn(
                    resolvedTheme === 'dark' ? "text-slate-400" : "text-slate-600"
                  )}>Department:</span>
                  <p className={cn(
                    "font-medium",
                    resolvedTheme === 'dark' ? "text-slate-200" : "text-slate-900"
                  )}>{user?.department}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Main Content Card */}
        <Card className={cn(
          resolvedTheme === 'dark'
            ? "bg-slate-900/50 border-slate-800"
            : "bg-white border-slate-200"
        )}>
          <CardHeader>
            <CardTitle className={cn(
              resolvedTheme === 'dark' ? "text-slate-100" : "text-slate-900"
            )}>Report Content</CardTitle>
            <CardDescription className={cn(
              resolvedTheme === 'dark' ? "text-slate-400" : "text-slate-600"
            )}>
              All fields marked with * are mandatory
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Achievements */}
            <div className="space-y-2">
              <Label htmlFor="achievements" className={cn(
                resolvedTheme === 'dark' ? "text-slate-200" : "text-slate-900"
              )}>
                What did you accomplish this week? <span className={cn(
                  resolvedTheme === 'dark' ? "text-red-400" : "text-red-600"
                )}>*</span>
              </Label>
              <Textarea
                id="achievements"
                placeholder="Example:&#10;- Completed user authentication module&#10;- Fixed 15 critical bugs&#10;- Conducted 5 code reviews&#10;- Mentored 2 junior developers&#10;- Deployed feature X to production"
                value={achievements}
                onChange={(e) => setAchievements(e.target.value)}
                rows={6}
                className={cn(
                  "resize-none",
                  resolvedTheme === 'dark'
                    ? "bg-slate-800/50 border-slate-700 text-slate-200 placeholder:text-slate-500"
                    : "bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400",
                  validationErrors.achievements && "border-red-500/50"
                )}
              />
              <div className="flex items-center justify-between text-xs">
                <span className={cn(
                  validationErrors.achievements
                    ? (resolvedTheme === 'dark' ? 'text-red-400' : 'text-red-600')
                    : (resolvedTheme === 'dark' ? 'text-slate-500' : 'text-slate-500')
                )}>
                  {validationErrors.achievements || 'Minimum 20 characters'}
                </span>
                <span className={cn(
                  resolvedTheme === 'dark' ? "text-slate-500" : "text-slate-500"
                )}>
                  {achievements.length} characters
                </span>
              </div>
            </div>

            {/* Challenges */}
            <div className="space-y-2">
              <Label htmlFor="challenges" className={cn(
                resolvedTheme === 'dark' ? "text-slate-200" : "text-slate-900"
              )}>
                What challenges did you face? <span className={cn(
                  resolvedTheme === 'dark' ? "text-red-400" : "text-red-600"
                )}>*</span>
              </Label>
              <Textarea
                id="challenges"
                placeholder="Example:&#10;- Integration issues with third-party API&#10;- Performance bottleneck in database queries&#10;- Unclear requirements for feature Y&#10;- Team member on leave, workload increased"
                value={challenges}
                onChange={(e) => setChallenges(e.target.value)}
                rows={4}
                className={cn(
                  "resize-none",
                  resolvedTheme === 'dark'
                    ? "bg-slate-800/50 border-slate-700 text-slate-200 placeholder:text-slate-500"
                    : "bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400",
                  validationErrors.challenges && "border-red-500/50"
                )}
              />
              <div className="flex items-center justify-between text-xs">
                <span className={cn(
                  validationErrors.challenges
                    ? (resolvedTheme === 'dark' ? 'text-red-400' : 'text-red-600')
                    : (resolvedTheme === 'dark' ? 'text-slate-500' : 'text-slate-500')
                )}>
                  {validationErrors.challenges || 'Minimum 10 characters'}
                </span>
                <span className={cn(
                  resolvedTheme === 'dark' ? "text-slate-500" : "text-slate-500"
                )}>
                  {challenges.length} characters
                </span>
              </div>
            </div>

            {/* Next Week Plan */}
            <div className="space-y-2">
              <Label htmlFor="nextWeekPlan" className={cn(
                resolvedTheme === 'dark' ? "text-slate-200" : "text-slate-900"
              )}>
                What are your plans for next week? <span className={cn(
                  resolvedTheme === 'dark' ? "text-red-400" : "text-red-600"
                )}>*</span>
              </Label>
              <Textarea
                id="nextWeekPlan"
                placeholder="Example:&#10;- Start working on feature Z&#10;- Complete pending code reviews&#10;- Attend sprint planning meeting&#10;- Resolve remaining bugs from this week&#10;- Document new API endpoints"
                value={nextWeekPlan}
                onChange={(e) => setNextWeekPlan(e.target.value)}
                rows={5}
                className={cn(
                  "resize-none",
                  resolvedTheme === 'dark'
                    ? "bg-slate-800/50 border-slate-700 text-slate-200 placeholder:text-slate-500"
                    : "bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400",
                  validationErrors.nextWeekPlan && "border-red-500/50"
                )}
              />
              <div className="flex items-center justify-between text-xs">
                <span className={cn(
                  validationErrors.nextWeekPlan
                    ? (resolvedTheme === 'dark' ? 'text-red-400' : 'text-red-600')
                    : (resolvedTheme === 'dark' ? 'text-slate-500' : 'text-slate-500')
                )}>
                  {validationErrors.nextWeekPlan || 'Minimum 20 characters'}
                </span>
                <span className={cn(
                  resolvedTheme === 'dark' ? "text-slate-500" : "text-slate-500"
                )}>
                  {nextWeekPlan.length} characters
                </span>
              </div>
            </div>

            {/* Blockers (Optional) */}
            <div className="space-y-2">
              <Label htmlFor="blockers" className={cn(
                resolvedTheme === 'dark' ? "text-slate-200" : "text-slate-900"
              )}>
                Any blockers or impediments? (Optional)
              </Label>
              <Textarea
                id="blockers"
                placeholder="Describe any blockers that need attention..."
                value={blockers}
                onChange={(e) => setBlockers(e.target.value)}
                rows={3}
                className={cn(
                  "resize-none",
                  resolvedTheme === 'dark'
                    ? "bg-slate-800/50 border-slate-700 text-slate-200 placeholder:text-slate-500"
                    : "bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400"
                )}
              />
              <p className={cn(
                "text-xs",
                resolvedTheme === 'dark' ? "text-slate-500" : "text-slate-500"
              )}>
                If you have blockers, please specify the severity below
              </p>
            </div>

            {/* Blocker Severity (Conditional) */}
            {blockers.trim().length > 0 && (
              <div className="space-y-2">
                <Label htmlFor="blockerSeverity" className={cn(
                  resolvedTheme === 'dark' ? "text-slate-200" : "text-slate-900"
                )}>
                  Blocker Severity <span className={cn(
                    resolvedTheme === 'dark' ? "text-red-400" : "text-red-600"
                  )}>*</span>
                </Label>
                <Select value={blockerSeverity} onValueChange={setBlockerSeverity}>
                  <SelectTrigger
                    id="blockerSeverity"
                    className={cn(
                      resolvedTheme === 'dark'
                        ? "bg-slate-800/50 border-slate-700 text-slate-200"
                        : "bg-slate-50 border-slate-300 text-slate-900",
                      validationErrors.blockerSeverity && "border-red-500/50"
                    )}
                  >
                    <SelectValue placeholder="Select severity..." />
                  </SelectTrigger>
                  <SelectContent className={cn(
                    resolvedTheme === 'dark'
                      ? "bg-slate-800 border-slate-700"
                      : "bg-white border-slate-200"
                  )}>
                    <SelectItem value="low">Low - Minor inconvenience</SelectItem>
                    <SelectItem value="medium">Medium - Slowing progress</SelectItem>
                    <SelectItem value="high">High - Blocking progress</SelectItem>
                    <SelectItem value="critical">Critical - Complete blocker</SelectItem>
                  </SelectContent>
                </Select>
                {validationErrors.blockerSeverity && (
                  <p className={cn(
                    "text-xs",
                    resolvedTheme === 'dark' ? "text-red-400" : "text-red-600"
                  )}>{validationErrors.blockerSeverity}</p>
                )}
              </div>
            )}

            {/* Additional Notes (Optional) */}
            <div className="space-y-2">
              <Label htmlFor="notes" className={cn(
                resolvedTheme === 'dark' ? "text-slate-200" : "text-slate-900"
              )}>
                Additional Notes (Optional)
              </Label>
              <Textarea
                id="notes"
                placeholder="Any other information you'd like to share..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                className={cn(
                  "resize-none",
                  resolvedTheme === 'dark'
                    ? "bg-slate-800/50 border-slate-700 text-slate-200 placeholder:text-slate-500"
                    : "bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400"
                )}
              />
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex gap-3">
          <Button
            type="submit"
            disabled={isSubmitting || !isValid}
            className="flex-1 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                <FileText className="mr-2 h-4 w-4" />
                Submit WSR
              </>
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate('/wsr')}
            disabled={isSubmitting}
            className={cn(
              resolvedTheme === 'dark'
                ? "border-slate-700 text-slate-300 hover:bg-slate-800"
                : "border-slate-300 text-slate-700 hover:bg-slate-100"
            )}
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
