---
id: maximizacion-numerica-de-la-verosimilitud
titulo: Maximización numérica de la verosimilitud
titulo_en: Numerical maximization of the likelihood
alias:
  - Newton-Raphson para verosimilitud
  - Fisher scoring
  - método de puntuación de Fisher
modulo: 6
submodulo: '6.2'
orden: 27
nivel: intermedio
prerrequisitos:
  - informacion-observada
  - metodo-de-newton
etiquetas:
  - inferencia
  - optimización
  - algoritmos iterativos
  - verosimilitud
resumen: >
  Cuando la ecuación de verosimilitud no tiene solución explícita, el máximo se busca con algoritmos
  iterativos como Newton-Raphson o Fisher scoring, que usan la score y la curvatura de la log-verosimilitud.
formula: '\theta_{k+1} = \theta_k - \frac{\ell''(\theta_k)}{\ell''''(\theta_k)}'
visualizacion:
  componente: LikelihoodLab
  parametros:
    modo: newton
    inicio: 1
referencias:
  - clave: casella-berger
    capitulo: '7'
  - clave: boyd
  - clave: wasserman
publicado: true
---

## Intuición

Para la media de una normal o la tasa de una Poisson, la ecuación $\ell'(\theta) = 0$ se despeja a mano. En la mayoría de los modelos reales no: la localización de una distribución de Cauchy, la forma de una gamma o los coeficientes de una regresión logística no tienen fórmula cerrada. Hay que buscar el máximo por aproximaciones sucesivas.

Newton-Raphson hace en cada paso algo sencillo: aproxima la log-verosimilitud alrededor del punto actual por una parábola, con la misma pendiente y la misma curvatura, y salta al vértice de esa parábola. Si el punto actual está cerca del máximo, la parábola es una copia fiel de la curva y el método converge en muy pocos pasos. Si está lejos, en una zona donde la curva es convexa, la parábola abre hacia arriba y el salto lleva en la dirección equivocada. Por eso el valor inicial importa.

## Definición

:::definicion[Newton-Raphson para la verosimilitud]
A partir de un valor inicial $\theta_0$, se itera
$$
\theta_{k+1} = \theta_k - \frac{\ell'(\theta_k)}{\ell''(\theta_k)} = \theta_k + \frac{U(\theta_k)}{J(\theta_k)}
$$
hasta que $|\theta_{k+1} - \theta_k|$ sea menor que una tolerancia.
:::

**Fisher scoring** sustituye la información observada $J(\theta_k)$ por la esperada $n\,I(\theta_k)$, que siempre es positiva y a menudo más estable: $\theta_{k+1} = \theta_k + U(\theta_k)/(n\,I(\theta_k))$. Con varios parámetros, $\ell''$ es la matriz hessiana y la división se vuelve la solución de un sistema lineal. Otras opciones son el ascenso de gradiente, los métodos cuasi-Newton y el algoritmo EM.

:::nota[Qué significa cada símbolo]
- $\theta_k$: aproximación en la iteración $k$; $\theta_0$: valor inicial.
- $\ell'$, $\ell''$: primera y segunda derivadas de la log-verosimilitud.
- $U(\theta)$: score; $J(\theta) = -\ell''(\theta)$: información observada.
- $I(\theta)$: información de Fisher de una observación; $n$: tamaño de muestra.
:::

## Cómo usar la visualización

La curva es la log-verosimilitud de la localización de una Cauchy con seis datos en dos grupos (marcas en el eje). En cada paso se dibuja la parábola de Taylor en el punto actual y el salto a su vértice; el encabezado muestra la cuenta del paso. El control fija el valor inicial.

Experimentos sugeridos:

1. Con inicio en 1, el método llega a 1.453, el máximo global, en tres pasos.
2. Inicio en -4.2: converge a -3.53, un máximo local más bajo que el global.
3. Inicio en -2: la parábola abre hacia arriba y el método termina en -2.63, un mínimo local. Inicio en 3: la parábola abre hacia abajo, pero el primer paso salta a -0.91, ya en la zona convexa, y también termina en -2.63. Inicio en 0: diverge.

## Ejemplo

Localización de una Cauchy con datos $-1$, $0.5$ y $2$, iniciando en $\theta_0 = 0$.

1. Derivadas: $\ell'(\theta) = \sum \frac{2(x_i - \theta)}{1 + (x_i - \theta)^2}$ y $\ell''(\theta) = \sum \frac{2[(x_i - \theta)^2 - 1]}{[1 + (x_i - \theta)^2]^2}$.
2. En $\theta_0 = 0$: $\ell' = -1 + 0.8 + 0.8 = 0.6$ y $\ell'' = 0 - 0.96 + 0.24 = -0.72$.
3. Paso: $\theta_1 = 0 - 0.6/(-0.72) = 0.833$.
4. Siguientes iteraciones: $\theta_2 = 0.407$, $\theta_3 = 0.502$, $\theta_4 = 0.500$; el máximo es $\hat{\theta} = 0.5$.
5. Con Fisher scoring ($n\,I = 3/2$), el primer paso sería $\theta_1 = 0 + 0.6/1.5 = 0.4$.

:::figura[Las iteraciones del ejemplo: tres datos de Cauchy e inicio en 0.]{componente="LikelihoodLab"}
```yaml
modo: newton
datos: [-1, 0.5, 2]
inicio: 0
```
:::

## Propiedades

- **Convergencia cuadrática** cerca de un máximo con $\ell'' < 0$: el número de cifras correctas se duplica en cada paso.
- **Sensible al inicio:** puede converger a máximos locales, a mínimos o diverger.
- **Fisher scoring** garantiza dirección de ascenso porque $n\,I > 0$; en familias exponenciales con parámetro natural coincide con Newton-Raphson.
- **Subproducto útil:** la curvatura en el punto final da el error estándar $1/\sqrt{J(\hat{\theta})}$.
- **Buen inicio:** el estimador de momentos o la mediana suelen ser buenos valores iniciales.

:::figura[Inicio en -4.2: el método converge rápido, pero a un máximo local que no es el global.]{componente="LikelihoodLab"}
```yaml
modo: newton
inicio: -4.2
```
:::

## Errores comunes

- **Aceptar el primer punto donde $\ell' = 0$.** Hay que comprobar que $\ell'' < 0$ y comparar con otros inicios.
- **Usar un solo valor inicial en verosimilitudes multimodales.** Lo prudente es probar varios y quedarse con el de mayor $\ell$.
- **Detener el algoritmo solo porque el paso es pequeño.** Conviene revisar también que la score sea casi cero.

:::figura[Inicio en -2: la parábola abre hacia arriba y el método converge a -2.63, un mínimo local de la log-verosimilitud.]{componente="LikelihoodLab"}
```yaml
modo: newton
inicio: -2
```
:::

:::figura[Inicio en 0, entre los dos grupos: la curva es convexa ahí y las iteraciones se alejan sin límite.]{componente="LikelihoodLab"}
```yaml
modo: newton
inicio: 0
```
:::

## Conexiones

La maximización numérica aplica el [[metodo-de-newton]] a la [[maxima-verosimilitud]], usando la [[funcion-score]] y la [[informacion-observada]]. La variante con la [[informacion-de-fisher]] es Fisher scoring. Para modelos con datos faltantes o variables latentes se usa el [[algoritmo-em]]. La [[distribucion-de-cauchy]] es el ejemplo clásico de verosimilitud multimodal.

## Formulario

:::formula[Newton-Raphson]
$$
\theta_{k+1} = \theta_k - \frac{\ell'(\theta_k)}{\ell''(\theta_k)}
$$

- $\theta_k$: aproximación actual; $\ell'$, $\ell''$: derivadas de la log-verosimilitud.
:::

:::formula[Fisher scoring]
$$
\theta_{k+1} = \theta_k + \frac{U(\theta_k)}{n\,I(\theta_k)}
$$

- $U$: score; $I$: información de Fisher de una observación; $n$: tamaño.
:::

:::formula[Cauchy de localización]
$$
\ell(\theta) = -\sum_{i=1}^{n}\log\big(1 + (x_i - \theta)^2\big)
$$

- $\theta$: localización; $x_i$: datos; escala igual a 1, constantes omitidas.
:::

:::formula[Derivadas de la log-verosimilitud de Cauchy]
$$
\ell'(\theta) = \sum_{i=1}^{n}\frac{2(x_i - \theta)}{1 + (x_i - \theta)^2},\qquad \ell''(\theta) = \sum_{i=1}^{n}\frac{2\big[(x_i - \theta)^2 - 1\big]}{\big[1 + (x_i - \theta)^2\big]^2}
$$

- $x_i$: datos; $\theta$: localización; $\ell''$ es positiva lejos de los datos.
:::
