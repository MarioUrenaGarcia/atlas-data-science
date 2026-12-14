---
id: pronostico-puntual-y-pronostico-probabilistico
titulo: Pronóstico puntual y pronóstico probabilístico
titulo_en: Point and probabilistic forecasts
alias:
  - pronóstico de densidad
  - pronóstico por cuantiles
  - distribución predictiva
modulo: 11
submodulo: '11.8'
orden: 3
nivel: intermedio
prerrequisitos:
  - horizonte-de-pronostico
  - esperanza-condicional
etiquetas:
  - pronóstico
  - incertidumbre
  - cuantiles
  - decisiones
resumen: >
  Un pronóstico puntual da un solo número; uno probabilístico da la distribución completa de los valores futuros. El punto
  óptimo depende de la pérdida: la media minimiza el error cuadrático y la mediana el absoluto.
formula: '\hat{y}^{\text{media}} = \mathbb{E}[y_{T+h} \mid \mathcal{F}_T],\qquad \hat{y}^{(\tau)} = F_{T+h}^{-1}(\tau)'
visualizacion:
  componente: ForecastViz
  parametros:
    modo: probabilistico
referencias:
  - clave: hyndman-fpp
publicado: true
---

## Intuición

"Mañana se venderán 120 panes" es un pronóstico puntual. "Mañana se venderán entre 95 y 150 panes con 90 % de probabilidad, lo más probable alrededor de 120" es un pronóstico probabilístico. El segundo sirve para decidir mejor: si sobrar pan cuesta poco y que falte cuesta mucho, conviene hornear más que el valor central; si es al revés, menos. Solo con la distribución completa se puede elegir la cantidad que minimiza el costo esperado.

Aun cuando se pide un solo número, cuál número conviene depende de cómo se mide el error. Si se penaliza el error al cuadrado, el mejor pronóstico es la media de la distribución futura; si se penaliza el error absoluto, la mediana; si los excesos y faltantes cuestan distinto, un cuantil. Por eso un pronóstico puntual sin decir qué representa es ambiguo.

## Definición

:::definicion[Pronóstico puntual y probabilístico]
Sea $F_{T+h}$ la distribución de $y_{T+h}$ dada la información $\mathcal{F}_T$. Un **pronóstico probabilístico** es una estimación de $F_{T+h}$, completa o mediante cuantiles. Un **pronóstico puntual** es un resumen de ella:
- la media $\mathbb{E}[y_{T+h} \mid \mathcal{F}_T]$ minimiza $\mathbb{E}[(y - \hat{y})^2]$;
- la mediana minimiza $\mathbb{E}|y - \hat{y}|$;
- el cuantil $\tau$, $F_{T+h}^{-1}(\tau)$, minimiza la pérdida pinball de nivel $\tau$.
:::

:::nota[Qué significa cada símbolo]
- $F_{T+h}$: distribución predictiva; $F_{T+h}^{-1}(\tau)$: su cuantil $\tau$.
- $\mathcal{F}_T$: información disponible en $T$.
- $\hat{y}$: pronóstico puntual; $\tau$: nivel de cuantil entre 0 y 1.
:::

## Cómo usar la visualización

Se muestra la distribución predictiva de la demanda de mañana, lognormal y asimétrica, con la mediana y el cuantil 0.9 fijados. En tres pasos se ven la densidad, la media y la mediana, y la cantidad óptima. Dos controles fijan el costo de cada unidad que sobra y de cada unidad que falta; la cantidad que minimiza el costo esperado es el cuantil $\tau = c_f/(c_f + c_s)$, que el encabezado calcula.

Experimentos sugeridos: igualar los costos y ver que el óptimo es la mediana; hacer el faltante cinco veces más caro y ver que el óptimo sube al cuantil 0.83; notar que la media queda a la derecha de la mediana por la asimetría.

## Ejemplo

Demanda futura con distribución lognormal de mediana 120 y cuantil 0.9 de 150. Cada pan que sobra cuesta 2 pesos y cada pan que falta, 8 pesos de venta perdida.

1. Cuantil óptimo: $\tau = 8/(8 + 2) = 0.8$.
2. Con $\sigma = (\log 150 - \log 120)/1.2816 = 0.174$ en escala logarítmica, el cuantil 0.8 es $120\,e^{0.8416 \times 0.174} = 139$ panes, más que la mediana.
3. Con costos iguales, $\tau = 0.5$: se hornearían 120.

:::figura[El pan del ejemplo, con mediana 120 y cuantil 0.9 de 150: con costos de 2 y 8 pesos el cuantil óptimo es 0.8 y la cantidad óptima 138.9 panes.]{componente="ForecastViz"}
```yaml
modo: probabilistico
mediana: 120
cuantil90: 150
sobra: 2
falta: 8
```
:::

## Propiedades

- **Pérdida y resumen** van juntos: elegir la métrica es elegir qué pronóstico puntual se busca.
- **Distribuciones asimétricas.** Media y mediana difieren; la diferencia importa en la decisión.
- **Evaluación probabilística** con pérdida pinball o CRPS.

:::figura[Con costos iguales el cuantil óptimo es 0.5: se hornea la mediana, 120 panes, no la media.]{componente="ForecastViz"}
```yaml
modo: probabilistico
mediana: 120
cuantil90: 150
sobra: 2
falta: 2
```
:::

## Errores comunes

- **Reportar solo un número** cuando la decisión depende del riesgo.
- **Evaluar un pronóstico de mediana con el RMSE.** Se castiga por no ser la media.
- **Suponer simetría.** Ventas, tiempos y precios suelen ser asimétricos.

## Conexiones

Formaliza el pronóstico en el [[horizonte-de-pronostico]] con la [[esperanza-condicional]]; los [[intervalos-de-pronostico]] resumen la distribución, y la [[perdida-pinball-y-crps]] la evalúa.

## Formulario

:::formula[Pronóstico de media]
$$
\hat{y} = \mathbb{E}[y_{T+h} \mid \mathcal{F}_T]
$$

- Minimiza el error cuadrático esperado.
:::

:::formula[Pronóstico por cuantil]
$$
\hat{y}^{(\tau)} = F_{T+h}^{-1}(\tau)
$$

- Minimiza la pérdida pinball de nivel $\tau$.
:::

:::formula[Cuantil óptimo con costos asimétricos]
$$
\tau^* = \frac{c_f}{c_f + c_s}
$$

- $c_f$: costo por unidad faltante; $c_s$: costo por unidad sobrante.
:::
