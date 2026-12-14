---
id: distribucion-predictiva-posterior
titulo: Distribución predictiva posterior
titulo_en: Posterior predictive distribution
alias:
  - predictiva posterior
  - distribución predictiva
modulo: 7
submodulo: '7.1'
orden: 24
nivel: intermedio
prerrequisitos:
  - distribucion-posterior
  - ley-de-la-varianza-total
relaciones:
  - tipo: relacionado
    id: distribucion-beta-binomial
  - tipo: contrasta
    id: distribucion-predictiva-previa
etiquetas:
  - predicción
  - incertidumbre del parámetro
  - simulación
  - datos futuros
resumen: >
  Distribución de datos futuros dados los observados: promedia el modelo sobre la posterior del parámetro.
  Es más dispersa que la predicción con el parámetro fijo porque suma la incertidumbre sobre él.
formula: 'p(\tilde{y} \mid y) = \int p(\tilde{y} \mid \theta)\,p(\theta \mid y)\,d\theta'
visualizacion:
  componente: PredictiveLab
  parametros:
    modo: posterior
    a: 46
    b: 14
    futuros: 20
    contexto: Una aerolínea regional llegó a tiempo en 45 de 58 vuelos; con prior uniforme la posterior es Beta(46, 14). ¿Cuántos de los próximos 20 vuelos llegarán a tiempo?
referencias:
  - clave: gelman-bda
  - clave: mcelreath
  - clave: bishop
publicado: true
---

## Intuición

Una aerolínea regional llegó a tiempo en 45 de sus últimos 58 vuelos. La pregunta práctica no es por la probabilidad de puntualidad $p$, sino por algo observable: ¿cuántos de los próximos 20 vuelos llegarán a tiempo?

Si se tomara $p$ igual a su media posterior, 0.767, y se usara una binomial, se ignoraría que $p$ no se conoce con exactitud. La predictiva posterior lo resuelve en dos etapas: se imagina un valor de $p$ creíble según la posterior, se simulan 20 vuelos con ese valor, y se repite muchas veces. El resultado mezcla dos fuentes de variación: la de los vuelos dado $p$ y la incertidumbre sobre $p$.

Por eso la predictiva es más ancha que la binomial con $p$ fijo. Con pocos datos la diferencia es grande; con muchos, la posterior se concentra y ambas se parecen.

## Definición

:::definicion[Distribución predictiva posterior]
Para datos futuros $\tilde{y}$ condicionalmente independientes de los observados $y$ dado $\theta$,
$$
p(\tilde{y} \mid y) = \int_\Theta p(\tilde{y} \mid \theta)\,p(\theta \mid y)\,d\theta.
$$
:::

donde $\tilde{y}$ son los datos futuros; $y$ los observados; $\theta$ el parámetro con espacio $\Theta$; $p(\tilde{y} \mid \theta)$ el modelo de muestreo; $p(\theta \mid y)$ la posterior.

Para simular: se extrae $\theta^{(s)} \sim p(\theta \mid y)$ y luego $\tilde{y}^{(s)} \sim p(\tilde{y} \mid \theta^{(s)})$; los $\tilde{y}^{(s)}$ son extracciones de la predictiva.

En el modelo beta-binomial con posterior $\operatorname{Beta}(a, b)$ y $m$ ensayos futuros, la predictiva es beta-binomial:
$$
P(\tilde{y} = k \mid y) = \binom{m}{k}\frac{B(a + k,\ b + m - k)}{B(a, b)}, \quad k = 0, \dots, m,
$$
donde $B$ es la función beta.

## Cómo usar la visualización

A la izquierda está la posterior de $p$ con el valor extraído en la última simulación (ámbar). A la derecha, las barras son las frecuencias de los éxitos simulados; los puntos llenos son la predictiva exacta y los huecos, la binomial con $p$ fijo en la media posterior. La semilla cambia las simulaciones.

Experimentos sugeridos:

1. Avanza paso a paso y observa que cada simulación usa un $p$ distinto: a veces 0.70, a veces 0.83.
2. Al final compara las desviaciones: 2.17 para la predictiva y 1.89 con $p$ fijo.
3. Mira las colas: con $p$ fijo, 12 o menos vuelos a tiempo parece más raro de lo que realmente es.

## Ejemplo

Posterior $p \sim \operatorname{Beta}(46, 14)$, con media $46/60 = 0.767$; se predicen $m = 20$ vuelos.

1. Media predictiva: $20 \cdot 0.767 = 15.33$ vuelos a tiempo.
2. Varianza predictiva: $\dfrac{m\,a\,b\,(a + b + m)}{(a + b)^2 (a + b + 1)} = \dfrac{20 \cdot 46 \cdot 14 \cdot 80}{60^2 \cdot 61} = 4.69$, desviación $2.17$.
3. Con $p$ fijo en 0.767: varianza $20 \cdot 0.767 \cdot 0.233 = 3.58$, desviación $1.89$.
4. $P(\tilde{y} = 15 \mid y) = 0.172$ y $P(\tilde{y} \le 12 \mid y) = 0.102$.

:::figura[Veinte vuelos futuros con posterior Beta(46, 14): la predictiva es más ancha que la binomial]{componente="PredictiveLab"}
```yaml
modo: posterior
a: 46
b: 14
futuros: 20
```
:::

## Propiedades

- **Varianza total.** $\operatorname{Var}(\tilde{y} \mid y) = \mathbb{E}[\operatorname{Var}(\tilde{y} \mid \theta) \mid y] + \operatorname{Var}(\mathbb{E}[\tilde{y} \mid \theta] \mid y)$: variabilidad del muestreo más incertidumbre del parámetro.
- **Formas cerradas conjugadas.** Beta-binomial para proporciones, binomial negativa para conteos de Poisson con prior gamma, normal con varianza $\tau_n^2 + \sigma^2$ en el modelo normal-normal, $t$ de Student si la varianza es desconocida.
- **Converge a la predicción con parámetro conocido.** Cuando la posterior se concentra en un punto, la predictiva tiende a $p(\tilde{y} \mid \theta_0)$.
- **Base de la validación.** Compararla con datos nuevos o reservados mide la calidad del modelo (puntajes logarítmicos, validación cruzada bayesiana).

:::figura[Con pocos datos, posterior Beta(8, 3): la diferencia con la binomial es mayor]{componente="PredictiveLab"}
```yaml
modo: posterior
a: 8
b: 3
futuros: 20
```
:::

## Errores comunes

- **Predecir con el parámetro estimado.** Usar $p(\tilde{y} \mid \hat{\theta})$ da intervalos de predicción demasiado angostos.
- **Confundirla con la posterior.** La posterior describe $\theta$; la predictiva describe datos observables.
- **Olvidar la dependencia entre datos futuros.** Los 20 vuelos futuros son independientes dado $p$, pero no marginalmente: comparten la misma incertidumbre sobre $p$.

## Conexiones

Se construye a partir de la [[distribucion-posterior]] y su dispersión se explica con la [[ley-de-la-varianza-total]]. En el modelo beta-binomial produce la [[distribucion-beta-binomial]]. Antes de observar datos se usa la [[distribucion-predictiva-previa]], y los [[chequeos-predictivos-posteriores]] la comparan con los datos observados.

## Formulario

:::formula[Predictiva posterior]
$$
p(\tilde{y} \mid y) = \int_\Theta p(\tilde{y} \mid \theta)\,p(\theta \mid y)\,d\theta
$$
- $\tilde{y}$: datos futuros; $y$: datos observados.
- $p(\tilde{y} \mid \theta)$: modelo; $p(\theta \mid y)$: posterior.
:::

:::formula[Predictiva beta-binomial]
$$
P(\tilde{y} = k \mid y) = \binom{m}{k}\frac{B(a + k,\ b + m - k)}{B(a, b)}
$$
- $m$: ensayos futuros; $k$: éxitos futuros.
- $a, b$: parámetros de la posterior beta; $B$: función beta.
:::

:::formula[Media y varianza beta-binomial]
$$
\mathbb{E}[\tilde{y} \mid y] = \frac{m a}{a + b}, \qquad \operatorname{Var}(\tilde{y} \mid y) = \frac{m a b (a + b + m)}{(a + b)^2 (a + b + 1)}
$$
- El factor $(a + b + m)/(a + b + 1)$ es la inflación de la varianza respecto a la binomial.
:::

:::formula[Varianza total de la predicción]
$$
\operatorname{Var}(\tilde{y} \mid y) = \mathbb{E}\big[\operatorname{Var}(\tilde{y} \mid \theta) \mid y\big] + \operatorname{Var}\big(\mathbb{E}[\tilde{y} \mid \theta] \mid y\big)
$$
- Primer término: variabilidad del muestreo; segundo: incertidumbre sobre $\theta$.
:::
