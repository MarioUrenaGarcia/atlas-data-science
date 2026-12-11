---
id: funcion-de-verosimilitud
titulo: Función de verosimilitud
titulo_en: Likelihood function
alias:
  - verosimilitud
  - likelihood
modulo: 6
submodulo: '6.2'
orden: 19
nivel: intermedio
prerrequisitos:
  - estimador-y-estimacion
  - distribucion-de-bernoulli
etiquetas:
  - inferencia
  - verosimilitud
  - modelos paramétricos
  - estimación puntual
resumen: >
  Es la probabilidad o densidad de los datos observados vista como función del parámetro, con los datos fijos.
  Compara qué tan bien explica cada valor del parámetro lo que se observó.
formula: 'L(\theta;\, x_1, \dots, x_n) = \prod_{i=1}^{n} f(x_i;\, \theta)'
visualizacion:
  componente: LikelihoodLab
  parametros:
    modo: verosimilitud
    modelo: bernoulli
    theta: 0.3
    nMaximo: 200
referencias:
  - clave: casella-berger
    capitulo: '6'
  - clave: wasserman
publicado: true
---

## Intuición

En un ensayo con 10 pacientes, 3 responden al tratamiento. Antes del ensayo, la probabilidad de respuesta $p$ fijaba qué tan probable era cada resultado. Después del ensayo, el resultado ya está fijo y lo que se desconoce es $p$. La misma fórmula, $p^3(1 - p)^7$, se lee ahora al revés: para cada valor de $p$ indica qué tan probable habría sido observar exactamente lo que se observó.

Esa función de $p$ es la **verosimilitud**. Un valor de $p$ con verosimilitud alta explica bien los datos; uno con verosimilitud baja los vuelve sorprendentes. Lo que importa son las comparaciones: si $L(0.3)$ es 2.3 veces $L(0.5)$, los datos favorecen a 0.3 sobre 0.5 en esa proporción. El valor absoluto de $L$ no tiene una interpretación propia.

## Definición

:::definicion[Función de verosimilitud]
Sean $x_1, \dots, x_n$ observaciones independientes de una distribución con densidad o función de masa $f(x;\, \theta)$. La **función de verosimilitud** es
$$
L(\theta) = L(\theta;\, x_1, \dots, x_n) = \prod_{i=1}^{n} f(x_i;\, \theta),
$$
considerada como función de $\theta$ con los datos fijos.
:::

La verosimilitud está definida salvo un factor constante que no depende de $\theta$: dos funciones proporcionales contienen la misma información. Por eso se suele trabajar con la **verosimilitud relativa** $L(\theta)/L(\hat{\theta})$, que vale 1 en el máximo.

:::nota[Qué significa cada símbolo]
- $\theta$: parámetro del modelo; $\hat{\theta}$: valor que maximiza $L$.
- $x_1, \dots, x_n$: datos observados, fijos; $n$: tamaño de muestra.
- $f(x;\, \theta)$: densidad (caso continuo) o función de masa (caso discreto) del modelo.
- $\prod$: producto sobre las $n$ observaciones, válido por la independencia.
:::

## Cómo usar la visualización

Se simulan respuestas de Bernoulli con $p = 0.3$ y se dibuja la verosimilitud relativa $L(p)/L(\hat{p})$ a medida que llegan datos. La línea continua es el máximo $\hat{p}$ y la discontinua el valor verdadero.

Experimentos sugeridos:

1. Observar el inicio: con un solo dato la verosimilitud es una recta, $p$ o $1 - p$.
2. Reproducir hasta 200 datos: la curva se vuelve una campana estrecha alrededor de 0.3.
3. Activar la escala logarítmica: la log-verosimilitud relativa es una parábola invertida cerca del máximo.

## Ejemplo

Ensayo clínico con 10 pacientes y 3 respuestas, con modelo de Bernoulli.

1. $L(p) = p^3(1 - p)^7$.
2. $L(0.3) = 0.027 \times 0.08235 = 0.002224$.
3. $L(0.5) = 0.5^{10} = 0.000977$.
4. Razón de verosimilitudes: $L(0.3)/L(0.5) = 2.28$: los datos favorecen a $p = 0.3$ frente a $p = 0.5$ por un factor de 2.28.
5. Ninguno de los dos números es una probabilidad de $p$: solo su cociente tiene interpretación.

:::figura[Diez pacientes simulados con probabilidad de respuesta 0.3: con tan pocos datos la verosimilitud todavía es ancha.]{componente="LikelihoodLab"}
```yaml
modo: verosimilitud
modelo: bernoulli
theta: 0.3
nMaximo: 10
```
:::

## Propiedades

- **Multiplicativa:** con datos independientes, cada observación nueva multiplica la verosimilitud por un factor; por eso la curva se afila.
- **Definida salvo constante:** multiplicar por algo que no depende de $\theta$ no cambia ninguna conclusión.
- **Depende de los datos a través de un suficiente:** por el teorema de factorización, $L(\theta)$ depende de la muestra solo a través de un estadístico suficiente.
- **Principio de verosimilitud:** dos experimentos con verosimilitudes proporcionales dan la misma evidencia sobre $\theta$.

:::figura[Verosimilitud de la media de una normal con desviación 1: depende de los datos solo a través de la media muestral.]{componente="LikelihoodLab"}
```yaml
modo: verosimilitud
modelo: normal-media
theta: 1
nMaximo: 50
```
:::

## Errores comunes

- **Tratarla como una densidad de $\theta$.** $\int L(\theta)\,d\theta$ no tiene por qué valer 1 y su área no tiene significado.
- **Leer $L(\theta)$ como $P(\theta \mid \text{datos})$.** Es $P(\text{datos} \mid \theta)$ vista como función de $\theta$.
- **Comparar verosimilitudes de conjuntos de datos distintos.** Las comparaciones válidas son entre valores de $\theta$ con los mismos datos.

:::figura[Tres conteos de Poisson: el área bajo la verosimilitud no vale 1 ni representa probabilidad alguna.]{componente="LikelihoodLab"}
```yaml
modo: verosimilitud
modelo: poisson
theta: 3
nMaximo: 3
```
:::

## Conexiones

La verosimilitud es la base de la [[maxima-verosimilitud]], de la [[log-verosimilitud]] y de la [[funcion-score]]. Su relación con los estadísticos con [[suficiencia]] la da el [[teorema-de-factorizacion-de-fisher-neyman]]. En el ejemplo se usa la [[distribucion-de-bernoulli]].

## Formulario

:::formula[Verosimilitud]
$$
L(\theta) = \prod_{i=1}^{n} f(x_i;\, \theta)
$$

- $\theta$: parámetro; $f$: densidad o masa del modelo; $x_i$: datos fijos; $n$: tamaño de muestra.
:::

:::formula[Verosimilitud relativa]
$$
R(\theta) = \frac{L(\theta)}{L(\hat{\theta})}
$$

- $R(\theta)$: verosimilitud relativa, entre 0 y 1; $\hat{\theta}$: maximizador de $L$.
:::

:::formula[Bernoulli]
$$
L(p) = p^{s}(1 - p)^{n - s}
$$

- $p$: probabilidad de éxito; $s$: número de éxitos; $n$: número de ensayos.
:::
