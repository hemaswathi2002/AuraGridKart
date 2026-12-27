{{/* Standard labels. Call with (dict "root" $ "name" <name> "component" <component>) */}}
{{- define "auragridkart.labels" -}}
{{ include "auragridkart.selector" . }}
app.kubernetes.io/component: {{ .component }}
app.kubernetes.io/part-of: auragridkart
app.kubernetes.io/managed-by: {{ .root.Release.Service }}
{{- end -}}

{{/* Immutable selector labels */}}
{{- define "auragridkart.selector" -}}
app.kubernetes.io/name: {{ .name }}
app.kubernetes.io/instance: {{ .root.Release.Name }}
{{- end -}}

{{- define "auragridkart.component" -}}
{{- if eq .name "postgres" -}}database
{{- else if eq .name "postgres-backup" -}}backup
{{- else -}}{{ (index .root.Values.services .name).component | default .root.Values.serviceDefaults.component }}
{{- end -}}
{{- end -}}
