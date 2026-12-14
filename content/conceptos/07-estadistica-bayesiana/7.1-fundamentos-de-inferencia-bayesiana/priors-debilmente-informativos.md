---
id: priors-debilmente-informativos
titulo: Priors débilmente informativos
titulo_en: Weakly informative priors
alias:
  - priors de regularización
  - priors suaves
modulo: 7
submodulo: '7.1'
orden: 15
nivel: intermedio
prerrequisitos:
  - priors-no-informativos
relaciones:
  - tipo: contrasta
    id: priors-no-informativos
  - tipo: relacionado
    id: priors-impropios
etiquetas:
  - elección del prior
  - regularización
  - separación
  - escala de los parámetros
resumen: >
  Priors que descartan valores absurdos sin imponer una conclusión. Estabilizan las estimaciones con pocos
  datos o con datos extremos y casi no influyen cuando los datos son abundantes.
formula: '\theta = \log\frac{p}{1-p} \sim \mathcal{N}(0,\ s^2)'
visualizacion:
  componente: PriorLab
  parametros:
    modo: debil
    exitos: 8
    ensayos: 8
    escala: 2.5
    contexto: Estudio piloto de un tratamiento; los 8 pacientes respondieron.
referencias:
  - clave: gelman-bda
    capitulo: '2.9'
  - clave: mcelreath
  - clave: murphy
publicado: true
---

## Intuición

En un estudio piloto, los 8 pacientes responden a un tratamiento nuevo. Con un prior plano en los log-momios de respuesta, la mejor estimación es "responden todos, siempre", y la posterior ni siquiera existe: cuanto mayores los log-momios, más verosímiles. Nadie con experiencia clínica cree que una tasa de respuesta sea exactamente 100 % por haber visto 8 casos.

Un prior débilmente informativo expresa lo que cualquier especialista aceptaría sin discusión: los log-momios de respuesta casi seguro están entre $-5$ y $5$ (tasas entre 0.7 % y 99.3 %). No dice si el tratamiento funciona; solo descarta valores absurdos. Con 8 de 8 la estimación queda alta pero finita, y con 800 pacientes el prior ya no se nota.

La idea es poner la información "débil" a propósito: menos de la que se tiene en realidad, para que nadie pueda acusar al prior de dirigir el resultado, pero la suficiente para que la inferencia sea estable.

## Definición

:::definicion[Prior débilmente informativo]
Un prior es débilmente informativo si su dispersión es deliberadamente mayor que la incertidumbre real sobre el parámetro, pero lo bastante acotada para asignar probabilidad despreciable a valores implausibles en la escala del problema.
:::

Un ejemplo estándar para una proporción en escala logit es
$$
\theta = \log\frac{p}{1 - p} \sim \mathcal{N}(0, s^2), \qquad p(\theta \mid x) \propto \sigma(\theta)^{x}\,(1 - \sigma(\theta))^{n - x}\,\phi(\theta/s),
$$
donde $\theta$ son los log-momios; $s$ es la desviación del prior (valores entre 1.5 y 2.5 son habituales); $\sigma(\theta) = 1/(1 + e^{-\theta})$ es la función logística que devuelve $p$; $\phi$ es la densidad normal estándar; $x$ son los éxitos en $n$ ensayos.

## Cómo usar la visualización

La gráfica está en la escala de los log-momios $\theta$. La curva gris discontinua es el prior normal; la ámbar es la verosimilitud (lo que daría un prior plano) y la continua es la posterior con el prior normal. El control cambia la desviación $s$ del prior.

Experimentos sugeridos:

1. Avanza hasta 8 de 8: la curva ámbar sube hacia la derecha sin bajar; con prior plano no hay posterior. La continua sí tiene un máximo.
2. Cambia $s$ de 2.5 a 1.5 y observa que la mediana de $p$ baja de 0.959 a 0.898.
3. En la figura de propiedades hay 6 de 8: ahora la curva ámbar también tiene máximo y las dos posteriores se parecen.

## Ejemplo

Datos: 8 respuestas en 8 pacientes; prior $\theta \sim \mathcal{N}(0, 2.5^2)$.

1. Con prior plano en $\theta$ la verosimilitud $\sigma(\theta)^8$ crece hacia $\theta \to \infty$ y su integral es infinita: no hay posterior.
2. Con el prior normal, la posterior se calcula en una rejilla: mediana de $\theta$ igual a $3.16$, es decir, $p = 0.959$.
3. Intervalo creíble al 95 % para $p$: $[0.731,\ 0.998]$.
4. Con $s = 1.5$ la mediana es $p = 0.898$ y el intervalo $[0.646,\ 0.986]$: un prior más estrecho tira más hacia $p = 0.5$.

:::figura[Ocho de ocho respuestas: el prior N(0, 2.5²) da una posterior finita]{componente="PriorLab"}
```yaml
modo: debil
exitos: 8
ensayos: 8
escala: 2.5
```
:::

## Propiedades

- **Regularización.** El prior normal en la escala logit equivale a una penalización cuadrática ($\theta^2/(2s^2)$) sobre el logaritmo de la posterior; es el análogo bayesiano de la regresión ridge.
- **Resuelve la separación.** En regresión logística con datos separables el estimador de máxima verosimilitud no existe; un prior débil devuelve coeficientes finitos.
- **Influencia proporcional a la escasez de datos.** Con $n$ grande, la verosimilitud es mucho más estrecha que el prior y la posterior casi no depende de $s$.
- **Depende de la escala del parámetro.** Un $\mathcal{N}(0, 2.5^2)$ es débil para un coeficiente con predictores estandarizados, pero muy informativo si el predictor se mide en miles.

:::figura[Seis de ocho respuestas: con datos menos extremos el prior apenas cambia la posterior]{componente="PriorLab"}
```yaml
modo: debil
exitos: 6
ensayos: 8
escala: 2.5
```
:::

## Errores comunes

- **Elegir la escala sin mirar las unidades.** Un prior "débil" en unidades crudas puede ser fortísimo o nulo; conviene estandarizar los predictores o razonar en la escala del resultado.
- **Confundir débil con plano.** El objetivo no es que el prior sea lo más ancho posible: un $\mathcal{N}(0, 100^2)$ en log-momios pone casi toda la masa en $p$ muy cercano a 0 o a 1.
- **Ajustar el prior después de ver la posterior.** Cambiar $s$ hasta obtener el resultado deseado invalida la inferencia; la escala se fija con conocimiento previo y se reporta un análisis de [[sensibilidad-al-prior]].

## Conexiones

Son la alternativa práctica a los [[priors-no-informativos]] y evitan muchos [[priors-impropios]]. Se relacionan con la regularización en el aprendizaje automático y con la [[distribucion-a-priori]] como herramienta de modelado. Su influencia se mide con la [[sensibilidad-al-prior]].

## Formulario

:::formula[Prior normal en los log-momios]
$$
\theta = \log\frac{p}{1 - p} \sim \mathcal{N}(0, s^2)
$$
- $p$: proporción; $\theta$: log-momios.
- $s$: desviación del prior, en unidades de log-momios.
:::

:::formula[Posterior en la escala logit]
$$
p(\theta \mid x) \propto \sigma(\theta)^{x}\,(1 - \sigma(\theta))^{n - x}\,\phi(\theta / s)
$$
- $\sigma(\theta) = 1/(1 + e^{-\theta})$: función logística.
- $\phi$: densidad normal estándar.
- $x$: éxitos; $n$: ensayos.
:::

:::formula[Penalización equivalente]
$$
\log p(\theta \mid x) = \log L(\theta) - \frac{\theta^2}{2s^2} + \text{constante}
$$
- $L(\theta)$: verosimilitud.
- $\theta^2/(2s^2)$: penalización cuadrática que aporta el prior.
:::
