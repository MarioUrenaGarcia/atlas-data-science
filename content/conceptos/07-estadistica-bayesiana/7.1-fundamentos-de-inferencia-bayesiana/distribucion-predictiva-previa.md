---
id: distribucion-predictiva-previa
titulo: Distribución predictiva previa
titulo_en: Prior predictive distribution
alias:
  - predictiva a priori
  - chequeo predictivo previo
modulo: 7
submodulo: '7.1'
orden: 25
nivel: intermedio
prerrequisitos:
  - evidencia-o-verosimilitud-marginal
  - priors-debilmente-informativos
relaciones:
  - tipo: contrasta
    id: distribucion-predictiva-posterior
etiquetas:
  - predicción
  - elección del prior
  - simulación
  - validación del modelo
resumen: >
  Distribución de los datos que el modelo genera antes de observar nada, al combinar el prior con el
  modelo de muestreo. Simularla revela si el prior implica datos absurdos.
formula: 'p(y) = \int p(y \mid \theta)\,p(\theta)\,d\theta'
visualizacion:
  componente: PredictiveLab
  parametros:
    modo: previa
    escala: 10
    ensayos: 20
    contexto: Modelo para los tiros libres que encesta una jugadora en un partido con 20 intentos, con prior normal en los log-momios de acierto.
referencias:
  - clave: gelman-bda
  - clave: mcelreath
  - clave: murphy
publicado: true
---

## Intuición

Antes de ver datos, un modelo bayesiano ya hace predicciones: si se sacan valores del prior y con cada uno se simulan datos, se obtiene lo que el modelo considera plausible observar. Esa es la distribución predictiva previa.

Un analista modela la proporción de tiros libres encestados con un prior normal en los log-momios y, para "no informar", le pone desviación 10. Parece prudente. Pero al simular partidos de 20 tiros, casi todos los resultados son 0 de 20 o 20 de 20: el prior está diciendo que las jugadoras o fallan todo o encestan todo. Nadie cree eso.

Revisar la predictiva previa es la forma práctica de juzgar un prior: es más fácil opinar sobre datos ("¿es creíble encestar 3 de 20?") que sobre parámetros en escalas abstractas. Con desviación 1.5, todos los resultados entre 0 y 20 aparecen con frecuencias razonables.

## Definición

:::definicion[Distribución predictiva previa]
$$
p(y) = \int_\Theta p(y \mid \theta)\,p(\theta)\,d\theta,
$$
la distribución marginal de los datos bajo el modelo conjunto $p(y, \theta) = p(y \mid \theta)\,p(\theta)$.
:::

donde $y$ son los datos posibles; $\theta$ el parámetro; $p(\theta)$ el prior; $p(y \mid \theta)$ el modelo de muestreo. Evaluada en los datos observados es la evidencia.

Para simular: $\theta^{(s)} \sim p(\theta)$ y luego $y^{(s)} \sim p(y \mid \theta^{(s)})$. En el ejemplo, $\theta^{(s)} \sim \mathcal{N}(0, s^2)$, $p^{(s)} = \sigma(\theta^{(s)})$ y $y^{(s)} \sim \operatorname{Binomial}(20, p^{(s)})$, con $\sigma$ la función logística.

## Cómo usar la visualización

Cada paso simula 10 partidos: un valor de los log-momios del prior y 20 tiros con la probabilidad que le corresponde. Las barras son las frecuencias simuladas; los puntos, la predictiva previa exacta. El control cambia la desviación $s$ del prior y la semilla cambia las simulaciones.

Experimentos sugeridos:

1. Con $s = 10$, observa que casi todas las barras se apilan en 0 y en 20.
2. Baja $s$ a 1.5 y observa que la predictiva se vuelve casi plana entre 0 y 20.
3. Baja $s$ a 0.25: ahora el prior afirma que la jugadora encesta cerca del 50 % casi seguro.

## Ejemplo

Prior $\theta \sim \mathcal{N}(0, s^2)$ en los log-momios; partidos de 20 tiros.

1. Con $s = 10$: $P(y = 0) + P(y = 20) = 0.725$ y $P(y = 10) = 0.008$. El prior "vago" concentra casi tres cuartas partes de la probabilidad en los dos extremos.
2. Con $s = 1.5$: $P(y = 0) + P(y = 20) = 0.058$ y $P(y = 10) = 0.051$; todos los resultados son plausibles.
3. Con $s = 1$: los extremos bajan a $0.013$ y $P(y = 10) = 0.073$.

:::figura[Prior N(0, 10²) en los log-momios: casi siempre 0 o 20 encestes]{componente="PredictiveLab"}
```yaml
modo: previa
escala: 10
ensayos: 20
```
:::

## Propiedades

- **Es la evidencia como función de los datos.** El valor $p(y_{\text{obs}})$ es la verosimilitud marginal que usan los factores de Bayes.
- **Requiere un prior propio.** Con priors impropios no hay distribución de la cual simular.
- **Prior plano en una escala, extremo en otra.** Un prior muy ancho en los log-momios equivale casi a un prior con masa en $p = 0$ y $p = 1$.
- **Herramienta de diseño.** Simular del modelo completo antes de ajustar permite comprobar que el código recupera los parámetros (calibración basada en simulación).

:::figura[Prior N(0, 1.5²): todos los resultados de 0 a 20 son plausibles]{componente="PredictiveLab"}
```yaml
modo: previa
escala: 1.5
ensayos: 20
```
:::

## Errores comunes

- **Juzgar un prior solo por su forma en el parámetro.** Un prior ancho puede implicar datos absurdos; hay que mirar sus consecuencias observables.
- **Ajustar el prior a los datos observados.** La predictiva previa se revisa contra conocimiento general (rangos físicamente posibles), no contra la muestra que se va a analizar.
- **Confundirla con la predictiva posterior.** La previa no usa los datos; la posterior sí.

## Conexiones

Su valor en los datos observados es la [[evidencia-o-verosimilitud-marginal]]. Sirve para elegir [[priors-debilmente-informativos]] y contrasta con la [[distribucion-predictiva-posterior]], que incorpora los datos. Los [[chequeos-predictivos-posteriores]] son su análogo después de observar.

## Formulario

:::formula[Predictiva previa]
$$
p(y) = \int_\Theta p(y \mid \theta)\,p(\theta)\,d\theta
$$
- $y$: datos posibles; $\theta$: parámetro.
- $p(\theta)$: prior; $p(y \mid \theta)$: modelo de muestreo.
:::

:::formula[Simulación en dos etapas]
$$
\theta^{(s)} \sim p(\theta), \qquad y^{(s)} \sim p(y \mid \theta^{(s)}), \qquad s = 1, \dots, S
$$
- $S$: número de simulaciones.
- Los $y^{(s)}$ son extracciones de la predictiva previa.
:::

:::formula[Modelo del ejemplo]
$$
\theta \sim \mathcal{N}(0, s^2),\quad p = \sigma(\theta) = \frac{1}{1 + e^{-\theta}},\quad y \mid p \sim \operatorname{Binomial}(n, p)
$$
- $s$: desviación del prior; $n$: tiros por partido.
- $\sigma$: función logística.
:::
