---
id: informacion-observada
titulo: Información observada
titulo_en: Observed information
alias:
  - información de Fisher observada
  - curvatura de la log-verosimilitud
modulo: 6
submodulo: '6.2'
orden: 23
nivel: intermedio
prerrequisitos:
  - informacion-de-fisher
  - maxima-verosimilitud
etiquetas:
  - inferencia
  - información
  - curvatura
  - error estándar
resumen: >
  Es la curvatura de la log-verosimilitud de los datos observados en el estimador de máxima verosimilitud,
  menos su segunda derivada. Su inverso aproxima la varianza del estimador sin calcular esperanzas.
formula: 'J(\hat{\theta}) = -\ell''''(\hat{\theta}) = -\frac{\partial^2}{\partial\theta^2}\sum_{i=1}^{n}\log f(x_i;\, \theta)\Big|_{\theta = \hat{\theta}}'
visualizacion:
  componente: LikelihoodLab
  parametros:
    modo: informacion
    modelo: exponencial
    theta: 1.2
    n: 30
referencias:
  - clave: casella-berger
    capitulo: '10'
  - clave: wasserman
publicado: true
---

## Intuición

La información de Fisher es un promedio sobre todas las muestras que podrían haberse obtenido. La **información observada** usa la única muestra que sí se obtuvo: mide directamente qué tan aguda es la log-verosimilitud de esos datos en su máximo. Si la curva cae rápido a los lados del máximo, la muestra concreta determina bien el parámetro.

Tiene dos ventajas prácticas. No requiere calcular ninguna esperanza, solo una segunda derivada (que una computadora puede aproximar numéricamente), y se adapta a la muestra: si los datos resultaron más o menos informativos de lo habitual, la información observada lo refleja. Por eso los programas de ajuste reportan errores estándar como $1/\sqrt{J(\hat{\theta})}$.

## Definición

:::definicion[Información observada]
Para datos $x_1, \dots, x_n$ con log-verosimilitud $\ell(\theta)$, la **información observada** es
$$
J(\theta) = -\ell''(\theta) = -\sum_{i=1}^{n}\frac{\partial^2}{\partial\theta^2}\log f(x_i;\, \theta),
$$
evaluada usualmente en $\hat{\theta}$. El error estándar aproximado del estimador de máxima verosimilitud es $1/\sqrt{J(\hat{\theta})}$.
:::

Su esperanza en el valor verdadero es la información de Fisher de la muestra: $\mathbb{E}_\theta[J(\theta)] = n\,I(\theta)$. En el máximo, $J(\hat{\theta}) > 0$; con varios parámetros es la matriz hessiana con signo cambiado.

:::nota[Qué significa cada símbolo]
- $J(\theta)$: información observada; $\ell''(\theta)$: segunda derivada de la log-verosimilitud.
- $\hat{\theta}$: estimador de máxima verosimilitud; $\theta$: parámetro.
- $f$: densidad o masa del modelo; $x_1, \dots, x_n$: datos; $n$: tamaño.
- $I(\theta)$: información de Fisher de una observación.
:::

## Cómo usar la visualización

Treinta duraciones exponenciales con tasa 1.2: la curva es la log-verosimilitud relativa y la línea discontinua la parábola $-\tfrac{1}{2}J(\hat{\lambda})(\lambda - \hat{\lambda})^2$, que tiene la misma curvatura en el máximo. Las lecturas muestran $J(\hat{\lambda})$ y el error estándar $1/\sqrt{J}$.

Experimentos sugeridos:

1. Reproducir: con pocos datos la parábola se separa de la curva a la derecha, porque la log-verosimilitud exponencial es asimétrica; con 30 la aproximación es buena cerca del máximo.
2. Subir la tasa a 3: $J = n/\hat{\lambda}^2$ baja y la curva se ensancha.
3. Cambiar la semilla: $J(\hat{\lambda})$ cambia de muestra en muestra, a diferencia de $n\,I(\lambda)$ con $\lambda$ fija.

## Ejemplo

Tiempos entre llegadas de autobuses, con modelo exponencial: $n = 8$ tiempos que suman 4 horas.

1. $\ell(\lambda) = 8\log\lambda - 4\lambda$, así que $\hat{\lambda} = 8/4 = 2$ por hora.
2. $\ell''(\lambda) = -8/\lambda^2$, de donde $J(2) = 8/4 = 2$.
3. Error estándar aproximado: $1/\sqrt{2} = 0.71$ por hora.
4. Intervalo aproximado al 95 %: $2 \pm 1.96 \times 0.71 = (0.61,\ 3.39)$.
5. Contraste con un modelo de Cauchy de localización y datos $-1$, $0.5$ y $2$: el máximo está en $\hat{\theta} = 0.5$ y $J(0.5) = 1.527$, mientras que $n\,I = 3 \times 0.5 = 1.5$. En modelos fuera de la familia exponencial las dos informaciones pueden diferir.

:::figura[Ocho tiempos simulados con tasa 2, como en el ejemplo: la curvatura es pequeña y el error estándar grande.]{componente="LikelihoodLab"}
```yaml
modo: informacion
modelo: exponencial
theta: 2
n: 8
```
:::

## Propiedades

- **Crece con $n$:** es una suma de $n$ términos, de modo que $J(\hat{\theta})/n$ tiende a $I(\theta)$.
- **Positiva en un máximo interior** de una log-verosimilitud derivable.
- **Coincide con la esperada** en el máximo para familias exponenciales en su parámetro natural y para la Poisson y la Bernoulli en sus parámetros usuales.
- **Recomendada para errores estándar:** condiciona a la muestra observada y suele dar mejores aproximaciones que $n\,I(\hat{\theta})$.

:::figura[Doscientas respuestas de Bernoulli con p = 0.5: la parábola y la curva casi coinciden y la curvatura es grande.]{componente="LikelihoodLab"}
```yaml
modo: informacion
modelo: bernoulli
theta: 0.5
n: 200
```
:::

## Errores comunes

- **Evaluarla en el valor verdadero.** En la práctica se desconoce; se evalúa en $\hat{\theta}$.
- **Usarla lejos del máximo.** Fuera del máximo, $-\ell''$ puede ser negativa (la curva es convexa) y no representa precisión alguna.
- **Creer que una curvatura grande garantiza un buen estimador.** Si el modelo está mal especificado, la curvatura mide precisión respecto a un modelo equivocado.

:::figura[Cauchy con dos grupos de datos e inicio en 3: Newton-Raphson termina en -2.63, donde la segunda derivada es positiva; ahí menos la segunda derivada es negativa y no mide precisión, porque es un mínimo local.]{componente="LikelihoodLab"}
```yaml
modo: newton
inicio: 3
```
:::

## Conexiones

La información observada es la versión muestral de la [[informacion-de-fisher]] y la curvatura de la [[log-verosimilitud]] en la [[maxima-verosimilitud]]. Su inverso da el error estándar que usan las [[propiedades-asintoticas-del-estimador-de-maxima-verosimilitud]] y es la segunda derivada que usa la [[maximizacion-numerica-de-la-verosimilitud]]. Es la derivada de la [[funcion-score]] con signo cambiado.

## Formulario

:::formula[Información observada]
$$
J(\theta) = -\ell''(\theta)
$$

- $J$: información observada; $\ell''$: segunda derivada de la log-verosimilitud; $\theta$: parámetro.
:::

:::formula[Error estándar aproximado]
$$
\operatorname{ee}(\hat{\theta}) \approx \frac{1}{\sqrt{J(\hat{\theta})}}
$$

- $\operatorname{ee}$: error estándar; $\hat{\theta}$: estimador de máxima verosimilitud.
:::

:::formula[Relación con la información de Fisher]
$$
\mathbb{E}_\theta[J(\theta)] = n\,I(\theta)
$$

- $I(\theta)$: información de Fisher de una observación; $n$: tamaño de muestra.
:::

:::formula[Exponencial]
$$
J(\hat{\lambda}) = \frac{n}{\hat{\lambda}^2}
$$

- $\hat{\lambda}$: tasa estimada; $n$: número de observaciones.
:::

:::formula[Intervalo aproximado del ejemplo]
$$
\hat{\lambda} \pm 1.96\,J(\hat{\lambda})^{-1/2} = 2 \pm 1.96 \times 0.71 = (0.61,\ 3.39)
$$

- $\hat{\lambda}$: tasa estimada; $J$: información observada.
:::

:::formula[Información observada en la Cauchy]
$$
J(\hat{\theta}) = -\sum_{i=1}^{n}\frac{2\big[(x_i - \hat{\theta})^2 - 1\big]}{\big[1 + (x_i - \hat{\theta})^2\big]^2},\qquad J(0.5) = 1.527
$$

- $x_i$: datos $-1$, $0.5$, $2$; $\hat{\theta} = 0.5$.
:::
