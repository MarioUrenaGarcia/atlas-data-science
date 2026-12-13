---
id: metodo-de-momentos
titulo: Método de momentos
titulo_en: Method of moments
alias:
  - estimador de momentos
  - método de los momentos
modulo: 6
submodulo: '6.2'
orden: 17
nivel: intermedio
prerrequisitos:
  - estimador-y-estimacion
  - momentos
  - ley-debil-de-los-grandes-numeros
etiquetas:
  - inferencia
  - estimación puntual
  - momentos
  - distribución gamma
resumen: >
  Estima los parámetros igualando los momentos teóricos de la distribución, que dependen de los parámetros,
  con los momentos de la muestra, y resolviendo el sistema de ecuaciones resultante.
formula: '\mathbb{E}_\theta[X^k] = \frac{1}{n}\sum_{i=1}^{n} X_i^k,\quad k = 1, \dots, p'
visualizacion:
  componente: LikelihoodLab
  parametros:
    modo: momentos
    forma: 3
    tasa: 1.5
    nMaximo: 500
referencias:
  - clave: casella-berger
    capitulo: '7'
  - clave: wasserman
publicado: true
---

## Intuición

Un taller registra cuánto tarda cada reparación y quiere describir esos tiempos con una distribución gamma, que tiene dos parámetros: la forma $\alpha$ y la tasa $\beta$. La teoría dice que una gamma tiene media $\alpha/\beta$ y varianza $\alpha/\beta^2$. Los datos dan una media y una varianza observadas. El método de momentos pide que la distribución elegida tenga exactamente esa media y esa varianza: dos condiciones para dos incógnitas.

La justificación es la ley de los grandes números: con muchos datos, la media muestral se acerca a la media verdadera y la varianza muestral a la varianza verdadera. Si los momentos muestrales se acercan a los teóricos, los parámetros que los igualan se acercan a los verdaderos. El método es sencillo y casi siempre tiene solución explícita, aunque no aprovecha toda la información de la muestra.

## Definición

:::definicion[Estimador de momentos]
Sea $X_1, \dots, X_n$ una muestra de una distribución con $p$ parámetros $\boldsymbol{\theta} = (\theta_1, \dots, \theta_p)$ y momentos teóricos $\mu_k(\boldsymbol{\theta}) = \mathbb{E}_{\boldsymbol{\theta}}[X^k]$. El **estimador de momentos** $\tilde{\boldsymbol{\theta}}$ es la solución del sistema
$$
\mu_k(\tilde{\boldsymbol{\theta}}) = m_k = \frac{1}{n}\sum_{i=1}^{n} X_i^k,\qquad k = 1, \dots, p.
$$
:::

Pueden usarse momentos centrales en lugar de los momentos alrededor del origen: igualar media y varianza es equivalente a igualar los dos primeros momentos. Se requiere que los momentos usados existan y que el sistema tenga solución única.

Para la gamma con forma $\alpha$ y tasa $\beta$, $\mu = \alpha/\beta$ y $\sigma^2 = \alpha/\beta^2$, de donde
$$
\tilde{\alpha} = \frac{\bar{X}^2}{\hat{\sigma}^2},\qquad \tilde{\beta} = \frac{\bar{X}}{\hat{\sigma}^2},\qquad \hat{\sigma}^2 = \frac{1}{n}\sum_{i=1}^{n}(X_i - \bar{X})^2.
$$

:::nota[Qué significa cada símbolo]
- $X_1, \dots, X_n$: muestra; $n$: tamaño de muestra.
- $\boldsymbol{\theta} = (\theta_1, \dots, \theta_p)$: vector de $p$ parámetros; $\tilde{\boldsymbol{\theta}}$: estimador de momentos.
- $\mu_k(\boldsymbol{\theta}) = \mathbb{E}_{\boldsymbol{\theta}}[X^k]$: momento teórico de orden $k$; $m_k$: momento muestral de orden $k$.
- $\alpha$, $\beta$: forma y tasa de la gamma; $\tilde{\alpha}$, $\tilde{\beta}$: sus estimadores.
- $\bar{X}$: media muestral; $\hat{\sigma}^2$: varianza muestral con divisor $n$.
:::

## Cómo usar la visualización

Datos de una gamma con forma 3 y tasa 1.5 llegan en tandas. El histograma muestra los datos acumulados, la curva discontinua es la densidad verdadera y la curva continua es la gamma con los parámetros estimados por momentos. Los controles cambian la forma y la tasa verdaderas.

Experimentos sugeridos:

1. Reproducir desde el inicio: con pocos datos la curva ajustada se aleja mucho de la verdadera; con 500 casi coinciden.
2. Detener la animación con unos 30 datos y cambiar la semilla: la forma estimada cambia mucho de una muestra a otra.
3. Bajar la forma a 0.5: la varianza muestral fluctúa mucho por la cola larga y las estimaciones tardan más en asentarse.

## Ejemplo

Tiempos de reparación, en horas: 2.1, 3.4, 1.2, 2.8 y 0.5.

1. Media: $\bar{x} = 10.0/5 = 2.0$.
2. Desviaciones: 0.1, 1.4, -0.8, 0.8 y -1.5; sus cuadrados suman $0.01 + 1.96 + 0.64 + 0.64 + 2.25 = 5.5$, así que $\hat{\sigma}^2 = 5.5/5 = 1.1$.
3. Forma: $\tilde{\alpha} = 2.0^2/1.1 = 3.64$.
4. Tasa: $\tilde{\beta} = 2.0/1.1 = 1.82$ por hora.
5. Comprobación: la gamma ajustada tiene media $3.64/1.82 = 2.0$ y varianza $3.64/1.82^2 = 1.1$, iguales a las muestrales.

:::figura[Ajuste por momentos de una gamma con forma 4 y tasa 2, parecida a la del ejemplo, con 300 datos simulados.]{componente="LikelihoodLab"}
```yaml
modo: momentos
forma: 4
tasa: 2
nMaximo: 300
```
:::

## Propiedades

- **Consistencia:** si los parámetros son funciones continuas de los momentos, la ley de los grandes números hace que $\tilde{\theta} \to \theta$ en probabilidad.
- **Normalidad asintótica:** por el método delta, $\sqrt{n}(\tilde{\theta} - \theta)$ tiende a una normal.
- **Eficiencia:** en general es menos eficiente que el estimador de máxima verosimilitud; coinciden en algunos casos, como la media de la normal o de la Poisson.
- **Punto de partida:** se usa como valor inicial para maximizar numéricamente la verosimilitud.

:::figura[Una gamma muy asimétrica (forma 1, es decir, exponencial): la varianza muestral es inestable y el ajuste necesita muchos datos.]{componente="LikelihoodLab"}
```yaml
modo: momentos
forma: 1
tasa: 0.5
nMaximo: 1000
```
:::

## Errores comunes

- **Aceptar valores imposibles.** Para una uniforme en $(0, \theta)$, el estimador de momentos es $2\bar{X}$, que puede quedar por debajo del máximo observado: un valor de $\theta$ incompatible con los datos.
- **Usar la varianza con divisor $n - 1$ sin decirlo.** El método iguala momentos, con divisor $n$; usar $n - 1$ da otro estimador (asintóticamente equivalente).
- **Aplicarlo cuando los momentos no existen.** La Cauchy no tiene media y el método no está definido.

:::figura[Uniforme en (0, 5) con muestras de 10: dos veces la media, el estimador de momentos, es mucho más disperso que el máximo corregido.]{componente="EstimatorLab"}
```yaml
modo: comparar
problema: maximo-uniforme
estimadores: [momentos, maximo-corregido]
n: 10
theta: 5
```
:::

## Conexiones

El método se apoya en los [[momentos]] y en la [[ley-debil-de-los-grandes-numeros]]. Es una alternativa sencilla a la [[maxima-verosimilitud]], y su generalización con más ecuaciones que parámetros es el método generalizado de momentos. Su comportamiento se juzga con el [[error-cuadratico-medio]] y la [[eficiencia-relativa]].

## Formulario

:::formula[Ecuaciones de momentos]
$$
\mu_k(\tilde{\boldsymbol{\theta}}) = \frac{1}{n}\sum_{i=1}^{n} X_i^k,\qquad k = 1, \dots, p
$$

- $\mu_k(\boldsymbol{\theta})$: momento teórico de orden $k$; $\tilde{\boldsymbol{\theta}}$: vector de estimadores; $X_i$: observaciones; $n$: tamaño; $p$: número de parámetros.
:::

:::formula[Gamma por momentos]
$$
\tilde{\alpha} = \frac{\bar{X}^2}{\hat{\sigma}^2},\qquad \tilde{\beta} = \frac{\bar{X}}{\hat{\sigma}^2}
$$

- $\bar{X}$: media muestral; $\hat{\sigma}^2$: varianza muestral con divisor $n$; $\alpha$, $\beta$: forma y tasa.
:::

:::formula[Uniforme por momentos]
$$
\tilde{\theta} = 2\bar{X}
$$

- $\theta$: extremo superior de la uniforme en $(0, \theta)$; $\bar{X}$: media muestral.
:::
