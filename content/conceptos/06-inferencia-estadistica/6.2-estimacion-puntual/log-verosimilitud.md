---
id: log-verosimilitud
titulo: Log-verosimilitud
titulo_en: Log-likelihood
alias:
  - logaritmo de la verosimilitud
  - función de log-verosimilitud
modulo: 6
submodulo: '6.2'
orden: 20
nivel: intermedio
prerrequisitos:
  - funcion-de-verosimilitud
  - funcion-exponencial-y-logaritmo-natural
etiquetas:
  - inferencia
  - verosimilitud
  - logaritmo
  - estimación puntual
resumen: >
  Es el logaritmo natural de la verosimilitud. Convierte el producto sobre las observaciones en una suma,
  tiene el mismo maximizador y es la forma en que la verosimilitud se calcula y se deriva en la práctica.
formula: '\ell(\theta) = \log L(\theta) = \sum_{i=1}^{n} \log f(x_i;\, \theta)'
visualizacion:
  componente: LikelihoodLab
  parametros:
    modo: verosimilitud
    modelo: exponencial
    theta: 1.2
    nMaximo: 300
    escalaLog: true
referencias:
  - clave: casella-berger
    capitulo: '7'
  - clave: wasserman
publicado: true
---

## Intuición

La verosimilitud de mil observaciones es un producto de mil números, muchos de ellos menores que 1. Si cada factor vale 0.1, el producto es $10^{-1000}$, un número tan pequeño que una computadora lo redondea a cero. Comparar dos valores del parámetro se vuelve imposible porque ambos dan cero.

El logaritmo resuelve el problema: convierte el producto en una suma, $1000 \times \log 0.1 = -2302.6$, un número perfectamente manejable. Como el logaritmo es creciente, el valor del parámetro que maximiza la verosimilitud es el mismo que maximiza su logaritmo. Además, derivar una suma es mucho más sencillo que derivar un producto. Por eso casi todo el trabajo con verosimilitudes se hace en escala logarítmica.

## Definición

:::definicion[Log-verosimilitud]
La **log-verosimilitud** de una muestra independiente $x_1, \dots, x_n$ es
$$
\ell(\theta) = \log L(\theta) = \sum_{i=1}^{n} \log f(x_i;\, \theta).
$$
:::

Como $\log$ es estrictamente creciente, $\arg\max_\theta \ell(\theta) = \arg\max_\theta L(\theta)$. Las diferencias de log-verosimilitud corresponden a cocientes de verosimilitud: $\ell(\theta_1) - \ell(\theta_2) = \log\big(L(\theta_1)/L(\theta_2)\big)$. Las constantes aditivas que no dependen de $\theta$ pueden omitirse.

:::nota[Qué significa cada símbolo]
- $\ell(\theta)$: log-verosimilitud; $L(\theta)$: verosimilitud; $\log$: logaritmo natural.
- $f(x;\, \theta)$: densidad o masa del modelo; $x_1, \dots, x_n$: datos; $n$: tamaño.
- $\theta_1$, $\theta_2$: dos valores del parámetro que se comparan.
:::

## Cómo usar la visualización

Duraciones exponenciales con tasa 1.2 llegan en tandas. La curva es la log-verosimilitud relativa $\ell(\lambda) - \ell(\hat{\lambda})$, que vale 0 en el máximo y se recorta en -10. El interruptor cambia a la verosimilitud sin logaritmo.

Experimentos sugeridos:

1. Reproducir: con muchos datos la curva cae muy rápido a ambos lados del máximo; una caída de 2 unidades corresponde a una verosimilitud 7.4 veces menor.
2. Desactivar la escala logarítmica con 300 datos: la verosimilitud es una aguja angosta y casi todo el eje queda en cero.
3. Observar la forma cerca del máximo: es aproximadamente una parábola, aunque lejos de él la curva es asimétrica.

## Ejemplo

Duración de cinco baterías, en horas: 2, 4, 3, 5 y 6, con modelo exponencial de tasa $\lambda$.

1. Densidad: $f(x;\, \lambda) = \lambda e^{-\lambda x}$, así que $\log f(x;\, \lambda) = \log\lambda - \lambda x$.
2. Log-verosimilitud: $\ell(\lambda) = 5\log\lambda - 20\lambda$, porque $\sum x_i = 20$.
3. Derivada: $\ell'(\lambda) = 5/\lambda - 20 = 0$, de donde $\hat{\lambda} = 0.25$ por hora.
4. Valor máximo: $\ell(0.25) = 5\log 0.25 - 5 = -11.93$.
5. Comparación: $\ell(0.5) = 5\log 0.5 - 10 = -13.47$, así que $L(0.25)/L(0.5) = e^{1.53} = 4.6$.

:::figura[Cinco duraciones simuladas con tasa 0.3: con tan pocos datos la log-verosimilitud baja lentamente.]{componente="LikelihoodLab"}
```yaml
modo: verosimilitud
modelo: exponencial
theta: 0.3
nMaximo: 5
escalaLog: true
```
:::

## Propiedades

- **Aditividad:** la log-verosimilitud de datos independientes es la suma de las contribuciones de cada observación.
- **Mismo maximizador** que la verosimilitud.
- **Concavidad en familias exponenciales:** en el parámetro natural, $\ell$ es cóncava y tiene a lo sumo un máximo.
- **Forma cuadrática cerca del máximo:** con muchos datos, $\ell(\theta) \approx \ell(\hat{\theta}) - \tfrac{1}{2}J(\hat{\theta})(\theta - \hat{\theta})^2$, donde $J$ es la información observada.

:::figura[En la media de una normal con desviación conocida la log-verosimilitud es exactamente una parábola y coincide con su aproximación cuadrática.]{componente="LikelihoodLab"}
```yaml
modo: informacion
modelo: normal-media
theta: 1
n: 10
```
:::

## Errores comunes

- **Pensar que el logaritmo cambia el estimador.** El maximizador es el mismo; lo que cambia es la escala de la curva.
- **Comparar log-verosimilitudes con constantes distintas.** Si en un cálculo se omite una constante y en otro no, las diferencias pierden sentido.
- **Interpretar el valor de $\ell(\hat{\theta})$ por sí solo.** Un número como -11.93 no dice nada sin otro valor con el cual compararlo.

:::figura[La misma clase de datos sin logaritmo: con 300 duraciones la verosimilitud es una aguja y los valores lejanos al máximo son indistinguibles de cero.]{componente="LikelihoodLab"}
```yaml
modo: verosimilitud
modelo: exponencial
theta: 2
nMaximo: 300
escalaLog: false
```
:::

## Conexiones

La log-verosimilitud es el logaritmo de la [[funcion-de-verosimilitud]] y se maximiza en la [[maxima-verosimilitud]]. Su derivada es la [[funcion-score]] y su curvatura es la [[informacion-observada]], cuyo valor esperado es la [[informacion-de-fisher]]. Usa las propiedades de la [[funcion-exponencial-y-logaritmo-natural]].

## Formulario

:::formula[Log-verosimilitud]
$$
\ell(\theta) = \sum_{i=1}^{n} \log f(x_i;\, \theta)
$$

- $\ell$: log-verosimilitud; $f$: densidad o masa; $x_i$: datos; $n$: tamaño; $\theta$: parámetro.
:::

:::formula[Cociente de verosimilitudes]
$$
\frac{L(\theta_1)}{L(\theta_2)} = e^{\ell(\theta_1) - \ell(\theta_2)}
$$

- $\theta_1$, $\theta_2$: valores comparados; $L$: verosimilitud.
:::

:::formula[Exponencial]
$$
\ell(\lambda) = n\log\lambda - \lambda\sum_{i=1}^{n} x_i,\qquad \hat{\lambda} = \frac{n}{\sum x_i}
$$

- $\lambda$: tasa; $x_i$: duraciones; $n$: número de observaciones.
:::

:::formula[Aproximación cuadrática]
$$
\ell(\theta) \approx \ell(\hat{\theta}) - \tfrac{1}{2}J(\hat{\theta})(\theta - \hat{\theta})^2
$$

- $J(\hat{\theta})$: información observada en el máximo.
:::
