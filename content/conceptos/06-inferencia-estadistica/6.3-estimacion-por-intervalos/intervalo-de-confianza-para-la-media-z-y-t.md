---
id: intervalo-de-confianza-para-la-media-z-y-t
titulo: Intervalo de confianza para la media (z y t)
titulo_en: Confidence interval for the mean (z and t)
alias:
  - intervalo z
  - intervalo t
  - intervalo de Student
modulo: 6
submodulo: '6.3'
orden: 4
nivel: basico
prerrequisitos:
  - intervalo-de-confianza
etiquetas:
  - inferencia
  - intervalos
  - media
  - distribución t
resumen: >
  Para la media de una población normal se usa el cuantil normal z si la desviación es conocida y el cuantil t
  de Student con n - 1 grados de libertad si se estima con la muestra, lo que da intervalos más anchos.
formula: '\bar{X} \pm z_{1-\alpha/2}\,\frac{\sigma}{\sqrt{n}}\qquad \text{o}\qquad \bar{X} \pm t_{n-1,\,1-\alpha/2}\,\frac{S}{\sqrt{n}}'
visualizacion:
  componente: IntervalCoverage
  parametros:
    modo: media
    metodo: t
    n: 4
    mu: 500
    sigma: 4
referencias:
  - clave: casella-berger
    capitulo: '9'
  - clave: degroot
  - clave: blitzstein-hwang
publicado: true
---

## Intuición

Una llenadora de botellas debe poner 500 ml en cada una. Si por años de registros se conoce la variabilidad de la máquina, $\sigma = 4$ ml, el error estándar de la media de 16 botellas es exactamente $4/\sqrt{16} = 1$ ml y basta el cuantil normal para el intervalo. Casi nunca se conoce $\sigma$: se estima con la desviación de la misma muestra, que también fluctúa. Con pocas botellas, a veces $s$ sale pequeña por azar y un intervalo con el cuantil normal sería demasiado estrecho.

La distribución $t$ de Student incorpora esa incertidumbre extra: tiene colas más pesadas que la normal, así que su cuantil es mayor y el intervalo, más ancho. Con muchos datos $s$ se estabiliza y la $t$ se confunde con la normal.

## Definición

:::definicion[Intervalos z y t]
Sea $X_1, \dots, X_n$ una muestra de $\mathcal{N}(\mu, \sigma^2)$.

- **Con $\sigma$ conocida:** $\bar{X} \pm z_{1-\alpha/2}\,\sigma/\sqrt{n}$, porque $(\bar{X} - \mu)/(\sigma/\sqrt{n}) \sim \mathcal{N}(0, 1)$.
- **Con $\sigma$ desconocida:** $\bar{X} \pm t_{n-1,\,1-\alpha/2}\,S/\sqrt{n}$, porque $(\bar{X} - \mu)/(S/\sqrt{n}) \sim t_{n-1}$.
:::

Ambos tienen cobertura exacta $1 - \alpha$ bajo normalidad. Sin normalidad, por el teorema central del límite son aproximadamente válidos con $n$ grande, y el intervalo $t$ es razonablemente robusto salvo con asimetría fuerte o valores atípicos.

:::nota[Qué significa cada símbolo]
- $\bar{X}$: media muestral; $S$: desviación estándar muestral; $n$: tamaño de muestra.
- $\mu$, $\sigma$: media y desviación de la población.
- $z_{1-\alpha/2}$: cuantil de la normal estándar (1.96 para 95 %).
- $t_{n-1,\,1-\alpha/2}$: cuantil de la $t$ de Student con $n - 1$ grados de libertad.
:::

## Cómo usar la visualización

Muestras de 4 botellas de una normal con media 500 ml y desviación 4 ml. El selector de método compara el intervalo $z$ con $\sigma$ conocida, el $t$ con $s$ y el $z$ usado incorrectamente con $s$.

Experimentos sugeridos:

1. Con el método $t$ y $n = 4$, la cobertura ronda el 95 %, aunque los intervalos varían mucho de ancho.
2. Cambiar a "z con s": los intervalos se acortan y la cobertura cae a cerca de 85 %.
3. Subir $n$ a 100 con "z con s": la cobertura vuelve a ser casi 95 %, porque $t_{99}$ y $z$ casi coinciden.

## Ejemplo

Llenado de 16 botellas con $\bar{x} = 498.5$ ml.

1. Con $\sigma = 4$ conocida: $498.5 \pm 1.960 \times 4/4 = 498.5 \pm 1.96$, es decir, $(496.54,\ 500.46)$.
2. Con $\sigma$ desconocida y $s = 4.6$: $t_{15,\,0.975} = 2.131$ y el semiancho es $2.131 \times 4.6/4 = 2.45$.
3. Intervalo $t$: $(496.05,\ 500.95)$, más ancho por el cuantil mayor y porque $s > \sigma$.
4. Ambos intervalos contienen 500: los datos son compatibles con un llenado correcto.

:::figura[Dieciséis botellas con la desviación conocida: los intervalos z tienen todos el mismo ancho, 3.92 ml.]{componente="IntervalCoverage"}
```yaml
modo: media
metodo: z
n: 16
mu: 500
sigma: 4
```
:::

## Propiedades

- **El cuantil $t$ decrece hacia $z$:** $t_{4} = 2.776$, $t_{15} = 2.131$, $t_{30} = 2.042$, $z = 1.960$.
- **Ancho fijo frente a ancho aleatorio:** el intervalo $z$ tiene ancho constante; el $t$ varía porque depende de $S$.
- **Robustez del $t$:** tolera desviaciones moderadas de la normalidad, sobre todo si la distribución es simétrica.
- **Tamaño de muestra:** para un semiancho $E$ con $\sigma$ conocida, $n = (z_{1-\alpha/2}\,\sigma/E)^2$.

:::figura[Cien botellas con el intervalo t: es casi igual al z, porque con 99 grados de libertad la t es casi normal.]{componente="IntervalCoverage"}
```yaml
modo: media
metodo: t
n: 100
mu: 500
sigma: 4
```
:::

## Errores comunes

- **Usar $z$ con la desviación muestral y pocos datos.** La cobertura real queda por debajo de la nominal.
- **Usar $t$ con datos muy asimétricos y muestras pequeñas.** El supuesto de normalidad pesa; conviene transformar los datos o usar métodos de remuestreo.
- **Usar $n$ grados de libertad en lugar de $n - 1$.** Se pierde uno al estimar la media con la que se calcula $S$.

:::figura[Cuatro botellas con z y la desviación muestral: el método promete 95 % pero falla con frecuencia.]{componente="IntervalCoverage"}
```yaml
modo: media
metodo: z-con-s
n: 4
mu: 500
sigma: 4
```
:::

## Conexiones

Son los casos principales del [[intervalo-de-confianza]] y se derivan de la [[distribucion-de-la-media-muestral]] y de la [[distribucion-t-de-student]]. Su generalización a dos grupos es el [[intervalo-para-la-diferencia-de-medias]] y su contraparte para observaciones nuevas es el [[intervalo-de-prediccion]].

## Formulario

:::formula[Intervalo z]
$$
\bar{X} \pm z_{1-\alpha/2}\,\frac{\sigma}{\sqrt{n}}
$$

- $\bar{X}$: media muestral; $n$: tamaño; $\sigma$: desviación conocida; $z_{1-\alpha/2}$: cuantil normal; $1 - \alpha$: nivel de confianza.
:::

:::formula[Intervalo t]
$$
\bar{X} \pm t_{n-1,\,1-\alpha/2}\,\frac{S}{\sqrt{n}}
$$

- $\bar{X}$: media muestral; $n$: tamaño; $S$: desviación muestral; $t_{n-1,\,1-\alpha/2}$: cuantil de Student con $n - 1$ grados de libertad.
:::

:::formula[Tamaño de muestra]
$$
n = \Big(\frac{z_{1-\alpha/2}\,\sigma}{E}\Big)^2
$$

- $E$: semiancho deseado; $\sigma$: desviación conocida; $z_{1-\alpha/2}$: cuantil normal; se redondea hacia arriba.
:::
