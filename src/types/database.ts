
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "abonos": {
                  Row: {
                    "creado_en": string,"creado_por": string,"id": string,"metodo": string,"monto": number,"negocio_id": string,"presupuesto_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "creado_en"?: string,"creado_por": string,"id"?: string,"metodo": string,"monto": number,"negocio_id": string,"presupuesto_id": string
                  }
                  Update: {
                    "creado_en"?: string,"creado_por"?: string,"id"?: string,"metodo"?: string,"monto"?: number,"negocio_id"?: string,"presupuesto_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "abonos_presupuesto_id_negocio_id_fkey"
      columns: ["presupuesto_id","negocio_id"]
isOneToOne: false
      referencedRelation: "presupuestos"
      referencedColumns: ["id","negocio_id"]
    }
                  ]
                },"auditoria": {
                  Row: {
                    "accion": string,"creado_en": string,"detalle": Json | null,"id": string,"negocio_id": string,"registro_id": string | null,"tabla": string,"usuario_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "accion": string,"creado_en"?: string,"detalle"?: Json | null,"id"?: string,"negocio_id": string,"registro_id"?: string | null,"tabla": string,"usuario_id"?: string | null
                  }
                  Update: {
                    "accion"?: string,"creado_en"?: string,"detalle"?: Json | null,"id"?: string,"negocio_id"?: string,"registro_id"?: string | null,"tabla"?: string,"usuario_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "auditoria_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "auditoria_usuario_id_negocio_id_fkey"
      columns: ["usuario_id","negocio_id"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id","negocio_id"]
    }
                  ]
                },"citas": {
                  Row: {
                    "creado_en": string,"creado_por": string | null,"estado": string,"id": string,"motivo_cancelacion": string | null,"negocio_id": string,"origen": string,"paciente_id": string,"periodo": unknown,"precio": number,"profesional_id": string,"sillon_id": string,"tratamiento_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "creado_en"?: string,"creado_por"?: string | null,"estado"?: string,"id"?: string,"motivo_cancelacion"?: string | null,"negocio_id": string,"origen": string,"paciente_id": string,"periodo": unknown,"precio": number,"profesional_id": string,"sillon_id": string,"tratamiento_id": string
                  }
                  Update: {
                    "creado_en"?: string,"creado_por"?: string | null,"estado"?: string,"id"?: string,"motivo_cancelacion"?: string | null,"negocio_id"?: string,"origen"?: string,"paciente_id"?: string,"periodo"?: unknown,"precio"?: number,"profesional_id"?: string,"sillon_id"?: string,"tratamiento_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "citas_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "citas_paciente_id_negocio_id_fkey"
      columns: ["paciente_id","negocio_id"]
isOneToOne: false
      referencedRelation: "pacientes"
      referencedColumns: ["id","negocio_id"]
    },{
      foreignKeyName: "citas_profesional_id_negocio_id_fkey"
      columns: ["profesional_id","negocio_id"]
isOneToOne: false
      referencedRelation: "profesionales"
      referencedColumns: ["id","negocio_id"]
    },{
      foreignKeyName: "citas_sillon_id_negocio_id_fkey"
      columns: ["sillon_id","negocio_id"]
isOneToOne: false
      referencedRelation: "sillones"
      referencedColumns: ["id","negocio_id"]
    },{
      foreignKeyName: "citas_tratamiento_id_negocio_id_fkey"
      columns: ["tratamiento_id","negocio_id"]
isOneToOne: false
      referencedRelation: "tratamientos"
      referencedColumns: ["id","negocio_id"]
    }
                  ]
                },"consentimientos": {
                  Row: {
                    "aceptado_en": string,"canal": string,"finalidad": string,"id": string,"negocio_id": string,"retirado_en": string | null,"titular_id": string,"titular_tipo": string,"version_politica": string
                  }
                  ComputedFields: never
                  Insert: {
                    "aceptado_en"?: string,"canal": string,"finalidad": string,"id"?: string,"negocio_id": string,"retirado_en"?: string | null,"titular_id": string,"titular_tipo": string,"version_politica": string
                  }
                  Update: {
                    "aceptado_en"?: string,"canal"?: string,"finalidad"?: string,"id"?: string,"negocio_id"?: string,"retirado_en"?: string | null,"titular_id"?: string,"titular_tipo"?: string,"version_politica"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "consentimientos_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"contactos": {
                  Row: {
                    "celular": string,"consentimiento_id": string,"creado_en": string,"estado": string,"id": string,"mensaje": string | null,"negocio_id": string,"nombre": string,"preferencia": string | null,"tratamiento_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "celular": string,"consentimiento_id": string,"creado_en"?: string,"estado"?: string,"id"?: string,"mensaje"?: string | null,"negocio_id": string,"nombre": string,"preferencia"?: string | null,"tratamiento_id"?: string | null
                  }
                  Update: {
                    "celular"?: string,"consentimiento_id"?: string,"creado_en"?: string,"estado"?: string,"id"?: string,"mensaje"?: string | null,"negocio_id"?: string,"nombre"?: string,"preferencia"?: string | null,"tratamiento_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "contactos_consentimiento_id_fkey"
      columns: ["consentimiento_id"]
isOneToOne: false
      referencedRelation: "consentimientos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "contactos_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "contactos_tratamiento_id_negocio_id_fkey"
      columns: ["tratamiento_id","negocio_id"]
isOneToOne: false
      referencedRelation: "tratamientos"
      referencedColumns: ["id","negocio_id"]
    }
                  ]
                },"evoluciones": {
                  Row: {
                    "creado_en": string,"creado_por": string,"id": string,"negocio_id": string,"nota": string,"paciente_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "creado_en"?: string,"creado_por": string,"id"?: string,"negocio_id": string,"nota": string,"paciente_id": string
                  }
                  Update: {
                    "creado_en"?: string,"creado_por"?: string,"id"?: string,"negocio_id"?: string,"nota"?: string,"paciente_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "evoluciones_paciente_id_negocio_id_fkey"
      columns: ["paciente_id","negocio_id"]
isOneToOne: false
      referencedRelation: "pacientes"
      referencedColumns: ["id","negocio_id"]
    }
                  ]
                },"fichas": {
                  Row: {
                    "actualizado_en": string,"actualizado_por": string | null,"alergias": string | null,"antecedentes": string | null,"negocio_id": string,"paciente_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actualizado_en"?: string,"actualizado_por"?: string | null,"alergias"?: string | null,"antecedentes"?: string | null,"negocio_id": string,"paciente_id": string
                  }
                  Update: {
                    "actualizado_en"?: string,"actualizado_por"?: string | null,"alergias"?: string | null,"antecedentes"?: string | null,"negocio_id"?: string,"paciente_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fichas_paciente_id_negocio_id_fkey"
      columns: ["paciente_id","negocio_id"]
isOneToOne: false
      referencedRelation: "pacientes"
      referencedColumns: ["id","negocio_id"]
    }
                  ]
                },"horario_atencion": {
                  Row: {
                    "abre": string,"cierra": string,"dia_semana": number,"negocio_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "abre": string,"cierra": string,"dia_semana": number,"negocio_id": string
                  }
                  Update: {
                    "abre"?: string,"cierra"?: string,"dia_semana"?: number,"negocio_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "horario_atencion_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"ia_configuracion": {
                  Row: {
                    "activa": boolean,"evaluacion_aprobada": boolean,"negocio_id": string,"tope_mensual_usd": number
                  }
                  ComputedFields: never
                  Insert: {
                    "activa"?: boolean,"evaluacion_aprobada"?: boolean,"negocio_id": string,"tope_mensual_usd"?: number
                  }
                  Update: {
                    "activa"?: boolean,"evaluacion_aprobada"?: boolean,"negocio_id"?: string,"tope_mensual_usd"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "ia_configuracion_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: true
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"intentos_login": {
                  Row: {
                    "actualizado_en": string,"bloqueado_hasta": string | null,"correo": string,"intentos": number
                  }
                  ComputedFields: never
                  Insert: {
                    "actualizado_en"?: string,"bloqueado_hasta"?: string | null,"correo": string,"intentos"?: number
                  }
                  Update: {
                    "actualizado_en"?: string,"bloqueado_hasta"?: string | null,"correo"?: string,"intentos"?: number
                  }
                  Relationships: [
                    
                  ]
                },"limites_peticiones": {
                  Row: {
                    "clave": string,"conteo": number,"ventana_inicio": string
                  }
                  ComputedFields: never
                  Insert: {
                    "clave": string,"conteo"?: number,"ventana_inicio": string
                  }
                  Update: {
                    "clave"?: string,"conteo"?: number,"ventana_inicio"?: string
                  }
                  Relationships: [
                    
                  ]
                },"modulos": {
                  Row: {
                    "codigo": string,"descripcion": string | null,"fase": string | null,"nombre": string
                  }
                  ComputedFields: never
                  Insert: {
                    "codigo": string,"descripcion"?: string | null,"fase"?: string | null,"nombre": string
                  }
                  Update: {
                    "codigo"?: string,"descripcion"?: string | null,"fase"?: string | null,"nombre"?: string
                  }
                  Relationships: [
                    
                  ]
                },"negocio_modulos": {
                  Row: {
                    "activado_en": string,"activo": boolean,"modulo_codigo": string,"negocio_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activado_en"?: string,"activo"?: boolean,"modulo_codigo": string,"negocio_id": string
                  }
                  Update: {
                    "activado_en"?: string,"activo"?: boolean,"modulo_codigo"?: string,"negocio_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "negocio_modulos_modulo_codigo_fkey"
      columns: ["modulo_codigo"]
isOneToOne: false
      referencedRelation: "modulos"
      referencedColumns: ["codigo"]
    },{
      foreignKeyName: "negocio_modulos_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"negocios": {
                  Row: {
                    "activo": boolean,"color_primario": string | null,"color_secundario": string | null,"correo": string | null,"creado_en": string,"direccion": string | null,"id": string,"logo_url": string | null,"nombre": string,"razon_social": string | null,"ruc": string | null,"slug": string,"whatsapp": string | null,"zona_horaria": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"color_primario"?: string | null,"color_secundario"?: string | null,"correo"?: string | null,"creado_en"?: string,"direccion"?: string | null,"id"?: string,"logo_url"?: string | null,"nombre": string,"razon_social"?: string | null,"ruc"?: string | null,"slug": string,"whatsapp"?: string | null,"zona_horaria"?: string
                  }
                  Update: {
                    "activo"?: boolean,"color_primario"?: string | null,"color_secundario"?: string | null,"correo"?: string | null,"creado_en"?: string,"direccion"?: string | null,"id"?: string,"logo_url"?: string | null,"nombre"?: string,"razon_social"?: string | null,"ruc"?: string | null,"slug"?: string,"whatsapp"?: string | null,"zona_horaria"?: string
                  }
                  Relationships: [
                    
                  ]
                },"odontograma_piezas": {
                  Row: {
                    "estado": string,"odontograma_id": string,"pieza": number
                  }
                  ComputedFields: never
                  Insert: {
                    "estado": string,"odontograma_id": string,"pieza": number
                  }
                  Update: {
                    "estado"?: string,"odontograma_id"?: string,"pieza"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "odontograma_piezas_odontograma_id_fkey"
      columns: ["odontograma_id"]
isOneToOne: false
      referencedRelation: "odontogramas"
      referencedColumns: ["id"]
    }
                  ]
                },"odontogramas": {
                  Row: {
                    "creado_en": string,"creado_por": string,"id": string,"negocio_id": string,"paciente_id": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "creado_en"?: string,"creado_por": string,"id"?: string,"negocio_id": string,"paciente_id": string,"version": number
                  }
                  Update: {
                    "creado_en"?: string,"creado_por"?: string,"id"?: string,"negocio_id"?: string,"paciente_id"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "odontogramas_paciente_id_negocio_id_fkey"
      columns: ["paciente_id","negocio_id"]
isOneToOne: false
      referencedRelation: "pacientes"
      referencedColumns: ["id","negocio_id"]
    }
                  ]
                },"pacientes": {
                  Row: {
                    "anonimizado": boolean,"celular": string,"consentimiento_id": string,"correo": string | null,"creado_en": string,"documento": string | null,"fecha_nacimiento": string | null,"id": string,"negocio_id": string,"nombre": string,"representante": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "anonimizado"?: boolean,"celular": string,"consentimiento_id": string,"correo"?: string | null,"creado_en"?: string,"documento"?: string | null,"fecha_nacimiento"?: string | null,"id"?: string,"negocio_id": string,"nombre": string,"representante"?: string | null
                  }
                  Update: {
                    "anonimizado"?: boolean,"celular"?: string,"consentimiento_id"?: string,"correo"?: string | null,"creado_en"?: string,"documento"?: string | null,"fecha_nacimiento"?: string | null,"id"?: string,"negocio_id"?: string,"nombre"?: string,"representante"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "pacientes_consentimiento_id_fkey"
      columns: ["consentimiento_id"]
isOneToOne: false
      referencedRelation: "consentimientos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pacientes_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"perfiles": {
                  Row: {
                    "activo": boolean,"correo": string,"creado_en": string,"id": string,"negocio_id": string,"nombre": string,"rol": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"correo": string,"creado_en"?: string,"id": string,"negocio_id": string,"nombre": string,"rol": string
                  }
                  Update: {
                    "activo"?: boolean,"correo"?: string,"creado_en"?: string,"id"?: string,"negocio_id"?: string,"nombre"?: string,"rol"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "perfiles_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"presupuesto_items": {
                  Row: {
                    "cantidad": number,"descripcion": string,"id": string,"negocio_id": string,"precio": number,"presupuesto_id": string,"tratamiento_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cantidad": number,"descripcion": string,"id"?: string,"negocio_id": string,"precio": number,"presupuesto_id": string,"tratamiento_id": string
                  }
                  Update: {
                    "cantidad"?: number,"descripcion"?: string,"id"?: string,"negocio_id"?: string,"precio"?: number,"presupuesto_id"?: string,"tratamiento_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "presupuesto_items_presupuesto_id_negocio_id_fkey"
      columns: ["presupuesto_id","negocio_id"]
isOneToOne: false
      referencedRelation: "presupuestos"
      referencedColumns: ["id","negocio_id"]
    },{
      foreignKeyName: "presupuesto_items_tratamiento_id_negocio_id_fkey"
      columns: ["tratamiento_id","negocio_id"]
isOneToOne: false
      referencedRelation: "tratamientos"
      referencedColumns: ["id","negocio_id"]
    }
                  ]
                },"presupuestos": {
                  Row: {
                    "abonado": number,"creado_en": string,"creado_por": string,"estado": string,"id": string,"negocio_id": string,"paciente_id": string,"total": number,"vigente_hasta": string
                  }
                  ComputedFields: never
                  Insert: {
                    "abonado"?: number,"creado_en"?: string,"creado_por": string,"estado"?: string,"id"?: string,"negocio_id": string,"paciente_id": string,"total": number,"vigente_hasta": string
                  }
                  Update: {
                    "abonado"?: number,"creado_en"?: string,"creado_por"?: string,"estado"?: string,"id"?: string,"negocio_id"?: string,"paciente_id"?: string,"total"?: number,"vigente_hasta"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "presupuestos_paciente_id_negocio_id_fkey"
      columns: ["paciente_id","negocio_id"]
isOneToOne: false
      referencedRelation: "pacientes"
      referencedColumns: ["id","negocio_id"]
    }
                  ]
                },"profesionales": {
                  Row: {
                    "activo": boolean,"creado_en": string,"especialidad": string | null,"id": string,"negocio_id": string,"nombre": string,"perfil_id": string | null,"visible_en_web": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"creado_en"?: string,"especialidad"?: string | null,"id"?: string,"negocio_id": string,"nombre": string,"perfil_id"?: string | null,"visible_en_web"?: boolean
                  }
                  Update: {
                    "activo"?: boolean,"creado_en"?: string,"especialidad"?: string | null,"id"?: string,"negocio_id"?: string,"nombre"?: string,"perfil_id"?: string | null,"visible_en_web"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "profesionales_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profesionales_perfil_id_negocio_id_fkey"
      columns: ["perfil_id","negocio_id"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id","negocio_id"]
    }
                  ]
                },"recordatorios": {
                  Row: {
                    "canal": string | null,"cita_id": string,"creado_en": string,"enviado_en": string | null,"estado": string,"id": string,"intentos": number,"negocio_id": string,"tipo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "canal"?: string | null,"cita_id": string,"creado_en"?: string,"enviado_en"?: string | null,"estado"?: string,"id"?: string,"intentos"?: number,"negocio_id": string,"tipo"?: string
                  }
                  Update: {
                    "canal"?: string | null,"cita_id"?: string,"creado_en"?: string,"enviado_en"?: string | null,"estado"?: string,"id"?: string,"intentos"?: number,"negocio_id"?: string,"tipo"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "recordatorios_cita_id_fkey"
      columns: ["cita_id"]
isOneToOne: false
      referencedRelation: "citas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "recordatorios_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"sillones": {
                  Row: {
                    "activo": boolean,"id": string,"negocio_id": string,"nombre": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"id"?: string,"negocio_id": string,"nombre": string
                  }
                  Update: {
                    "activo"?: boolean,"id"?: string,"negocio_id"?: string,"nombre"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "sillones_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"tratamientos": {
                  Row: {
                    "activo": boolean,"creado_en": string,"descripcion": string | null,"duracion_min": number,"id": string,"negocio_id": string,"nombre": string,"orden": number,"precio": number,"visible_en_web": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"creado_en"?: string,"descripcion"?: string | null,"duracion_min": number,"id"?: string,"negocio_id": string,"nombre": string,"orden"?: number,"precio": number,"visible_en_web"?: boolean
                  }
                  Update: {
                    "activo"?: boolean,"creado_en"?: string,"descripcion"?: string | null,"duracion_min"?: number,"id"?: string,"negocio_id"?: string,"nombre"?: string,"orden"?: number,"precio"?: number,"visible_en_web"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "tratamientos_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "web_horario": {
                  Row: {
                    "abre": string,"cierra": string,"dia_semana": number,"negocio_slug": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"web_negocio": {
                  Row: {
                    "correo": string | null,"direccion": string | null,"nombre": string,"slug": string,"whatsapp": string | null
                  }
                  ComputedFields: never
                  Insert: {
                           "correo"?: string | null,"direccion"?: string | null,"nombre"?: string | null,"slug"?: string | null,"whatsapp"?: string | null
                         }
                        Update: {
                           "correo"?: string | null,"direccion"?: string | null,"nombre"?: string | null,"slug"?: string | null,"whatsapp"?: string | null
                         }
                        Relationships: [
                    
                  ]
                },"web_profesionales": {
                  Row: {
                    "especialidad": string | null,"id": string,"negocio_slug": string,"nombre": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"web_tratamientos": {
                  Row: {
                    "descripcion": string | null,"duracion_min": number,"id": string,"negocio_slug": string,"nombre": string,"orden": number,"precio": number
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "agregar_evolucion":
{ Args: { "p_nota": string,"p_paciente": string }; Returns: string
                           },
"cambiar_estado_cita":
{ Args: { "p_estado": string,"p_id": string,"p_motivo"?: string }; Returns: undefined
                           },
"cambiar_estado_perfil":
{ Args: { "p_activo": boolean,"p_id": string }; Returns: undefined
                           },
"cambiar_rol_perfil":
{ Args: { "p_id": string,"p_rol": string }; Returns: undefined
                           },
"clinico_de_paciente":
{ Args: { "p_paciente": string }; Returns: string
                           },
"consumir_cuota":
{ Args: { "p_clave": string,"p_limite": number,"p_ventana_segundos": number }; Returns: boolean
                           },
"crear_cita_panel":
{ Args: { "p_inicio": string,"p_paciente": string,"p_tratamiento": string }; Returns: string
                           },
"crear_paciente":
{ Args: { "p_celular": string,"p_consentimiento": boolean,"p_correo": string,"p_documento": string,"p_fecha_nacimiento": string,"p_nombre": string,"p_representante": string,"p_version_politica": string }; Returns: string
                           },
"crear_perfil_invitado":
{ Args: { "p_correo": string,"p_id": string,"p_nombre": string,"p_rol": string }; Returns: undefined
                           },
"crear_presupuesto":
{ Args: { "p_dias"?: number,"p_items": Json,"p_paciente": string }; Returns: string
                           },
"generar_recordatorios":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"guardar_ficha":
{ Args: { "p_alergias": string,"p_antecedentes": string,"p_paciente": string }; Returns: undefined
                           },
"guardar_odontograma":
{ Args: { "p_paciente": string,"p_piezas": Json }; Returns: number
                           },
"guardar_tratamiento":
{ Args: { "p_activo": boolean,"p_descripcion": string,"p_duracion_min": number,"p_id": string,"p_nombre": string,"p_precio": number,"p_visible": boolean }; Returns: string
                           },
"horarios_disponibles":
{ Args: { "p_fecha": string,"p_tratamiento": string }; Returns: {
              "fin": string,"inicio": string,"profesional_id": string,"sillon_id": string
            }[]
                           },
"horarios_web":
{ Args: { "p_fecha": string,"p_slug": string,"p_tratamiento": string }; Returns: {
              "inicio": string
            }[]
                           },
"limpiar_intentos_login":
{ Args: { "p_correo": string }; Returns: undefined
                           },
"limpieza_programada":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"login_bloqueado":
{ Args: { "p_correo": string }; Returns: string
                           },
"marcar_contacto_atendido":
{ Args: { "p_id": string }; Returns: undefined
                           },
"marcar_recordatorio_enviado":
{ Args: { "p_id": string }; Returns: undefined
                           },
"mi_negocio":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"mi_rol":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"permitir_recuperacion":
{ Args: { "p_correo": string }; Returns: boolean
                           },
"recordatorios_por_enviar":
{ Args: { "p_limite"?: number }; Returns: {
              "celular": string,"clinica": string,"id": string,"inicio": string,"intentos": number,"paciente": string
            }[]
                           },
"registrar_abono":
{ Args: { "p_id": string,"p_metodo": string,"p_monto": number }; Returns: string
                           },
"registrar_auditoria":
{ Args: { "p_accion": string,"p_detalle"?: Json,"p_registro_id": string,"p_tabla": string }; Returns: undefined
                           },
"registrar_intento_login_fallido":
{ Args: { "p_correo": string }; Returns: string
                           },
"reservar_cita_web":
{ Args: { "p_celular": string,"p_inicio": string,"p_nombre": string,"p_slug": string,"p_tratamiento": string,"p_version_politica": string }; Returns: string
                           },
"responder_presupuesto":
{ Args: { "p_acepta": boolean,"p_id": string }; Returns: undefined
                           },
"resultado_recordatorio":
{ Args: { "p_id": string,"p_ok": boolean }; Returns: undefined
                           },
"slots_libres":
{ Args: { "p_fecha": string,"p_negocio": string,"p_tratamiento": string }; Returns: {
              "fin": string,"inicio": string,"profesional_id": string,"sillon_id": string
            }[]
                           },
"solicitar_contacto":
{ Args: { "p_celular": string,"p_mensaje": string,"p_nombre": string,"p_preferencia": string,"p_slug": string,"p_tratamiento_id": string,"p_version_politica": string }; Returns: boolean
                           },
"ver_ficha":
{ Args: { "p_paciente": string }; Returns: Json
                           },
"ver_odontograma":
{ Args: { "p_paciente": string }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
