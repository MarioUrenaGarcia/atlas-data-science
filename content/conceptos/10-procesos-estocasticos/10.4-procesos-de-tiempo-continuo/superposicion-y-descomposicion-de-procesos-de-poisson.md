---
id: superposicion-y-descomposicion-de-procesos-de-poisson
titulo: Superposición y descomposición de procesos de Poisson
titulo_en: Superposition and thinning of Poisson processes
alias:
  - adelgazamiento
  - mezcla de procesos de Poisson
  - división de un proceso de Poisson
modulo: 10
submodulo: '10.4'
orden: 3
nivel: intermedio
prerrequisitos:
  - tiempos-entre-llegadas-exponenciales
etiquetas:
  - proceso de Poisson
  - superposición
  - adelgazamiento
  - independencia
resumen: >
  La suma de procesos de Poisson independientes es de Poisson con la suma de las tasas, y clasificar
  al azar las llegadas de un proceso de Poisson produce procesos de Poisson independientes.
formula: 'N_1 + N_2 \sim \text{PP}(\lambda_1 + \lambda_2); \qquad N \sim \text{PP}(\lambda) \Rightarrow N_i \sim \text{PP}(\lambda p_i) \text{ independientes}'
visualizacion:
  componente: PointProcessTimeline
  parametros:
    modo: superposicion
    operacion: combinar
    tasas: [2, 3]
    horizonte: 4
    corridas: 200
referencias:
  - clave: ross-procesos
  - clave: karlin-taylor
publicado: true
---

## Intuición

Una cafetería recibe clientes que llegan caminando y pedidos que llegan por una aplicación. Si cada corriente es de Poisson y no se influyen entre sí, la corriente total de clientes también es de Poisson, y su tasa es la suma. Juntar corrientes independientes no destruye el azar puro: lo conserva.

El proceso inverso también funciona. Si de los clientes que llegan, cada uno pide postre con probabilidad 0.3 sin importar lo que hagan los demás, los clientes con postre forman un proceso de Poisson con tasa $0.3\lambda$, y los que no piden postre otro con tasa $0.7\lambda$. Lo sorprendente es que estos dos procesos son independientes: saber cuántos pidieron postre en una hora no dice nada sobre cuántos no lo pidieron.

Estas dos operaciones, superponer y adelgazar, permiten construir modelos complejos a partir de piezas simples y son la base de las redes de colas y de la simulación de procesos con varias clases de eventos.

## Definición

:::teorema[Superposición]
Si $N_1, \dots, N_k$ son procesos de Poisson independientes con tasas $\lambda_1, \dots, \lambda_k$, entonces $N = N_1 + \cdots + N_k$ es un proceso de Poisson con tasa $\lambda = \lambda_1 + \cdots + \lambda_k$. Cada llegada de $N$ proviene de $N_i$ con probabilidad $\lambda_i/\lambda$, independientemente de las demás.
:::

:::teorema[Descomposición o adelgazamiento]
Si $N$ es un proceso de Poisson con tasa $\lambda$ y cada llegada se asigna a la clase $i$ con probabilidad $p_i$ ($\sum_i p_i = 1$), independientemente de todo lo demás, los procesos $N_1, \dots, N_k$ de cada clase son procesos de Poisson **independientes** con tasas $\lambda p_1, \dots, \lambda p_k$.
:::

:::nota[Qué significa cada símbolo]
- $N_i$: proceso de conteo de la corriente o clase $i$.
- $\lambda_i$: tasa de la corriente $i$.
- $N$: proceso total.
- $\lambda$: tasa total.
- $k$: número de corrientes o clases.
- $p_i$: probabilidad de que una llegada pertenezca a la clase $i$.
- $\text{PP}(\lambda)$: proceso de Poisson con tasa $\lambda$.
:::

## Cómo usar la visualización

En el modo de combinar, varias corrientes de colores llegan por carriles separados y se mezclan en un carril común; el histograma del conteo combinado al final del horizonte se compara con la Poisson de la suma de tasas. En el modo de separar, una sola corriente se reparte en clases de colores y una nube de puntos muestra los conteos de dos clases en muchas corridas, con su correlación.

Experimentos sugeridos:

- Combinando tasas 2 y 3, verifica que la media del conteo combinado se acerca a $5T$.
- En la figura de separación, observa que la nube de conteos no tiene inclinación: la correlación es cercana a 0.

## Ejemplo

A la cafetería llegan clientes a pie con $\lambda_1 = 2$ por hora y pedidos por la aplicación con $\lambda_2 = 3$ por hora, de forma independiente.

1. Total: proceso de Poisson con $\lambda = 5$ por hora; en 4 horas se esperan 20 llegadas.
2. Probabilidad de que la siguiente llegada sea por la aplicación: $3/5 = 0.6$.
3. Tiempo hasta la primera llegada de cualquier tipo: exponencial con media $1/5$ de hora, 12 minutos.
4. Si 30 % de los clientes piden postre, los pedidos de postre forman un proceso de Poisson con tasa $0.3 \cdot 5 = 1.5$ por hora, y los demás con tasa $3.5$.
5. En 4 horas, el número de postres es $\text{Poisson}(6)$ y el de clientes sin postre $\text{Poisson}(14)$, independientes entre sí.

:::figura[El ejemplo de la cafetería: corrientes de 2 y 3 llegadas por hora se combinan en una de 5; en 4 horas el conteo total es Poisson(20).]{componente="PointProcessTimeline"}
```yaml
modo: superposicion
operacion: combinar
tasas: [2, 3]
horizonte: 4
corridas: 300
```
:::

:::figura[El ejemplo de los postres: una corriente de 5 por hora se separa en 30 % con postre y 70 % sin postre; los conteos de ambas clases no están correlacionados.]{componente="PointProcessTimeline"}
```yaml
modo: superposicion
operacion: separar
tasa: 5
probabilidades: [0.3, 0.7]
horizonte: 4
corridas: 300
```
:::

## Propiedades

- **Tasas que se suman.** La superposición de $k$ corrientes independientes tiene tasa $\sum_i \lambda_i$.
- **Origen de cada llegada.** Cada llegada del proceso combinado viene de la corriente $i$ con probabilidad $\lambda_i / \lambda$.
- **Independencia tras el adelgazamiento.** Las clases resultan independientes, algo que no pasa con un número fijo de llegadas: con $n$ fijo, los conteos de las clases son multinomiales y negativamente correlacionados.
- **Primer evento.** El tiempo hasta el primer evento de la superposición es el mínimo de exponenciales, con tasa $\sum_i \lambda_i$.
- **Muchas fuentes pequeñas.** La superposición de muchos procesos de renovación independientes, cada uno poco frecuente, se aproxima a un proceso de Poisson.

:::figura[Propiedad de las tasas que se suman: tres líneas de ensamblaje con 1, 1.5 y 2.5 fallas por turno producen 5 fallas por turno en total.]{componente="PointProcessTimeline"}
```yaml
modo: superposicion
operacion: combinar
tasas: [1, 1.5, 2.5]
horizonte: 3
corridas: 300
```
:::

## Errores comunes

- **Superponer corrientes dependientes.** Si una corriente provoca a la otra, la suma no es de Poisson.
- **Clasificar llegadas con una regla que depende de la historia.** Si la clase depende de las llegadas anteriores, por ejemplo alternando, las clases no son de Poisson.
- **Pensar que los conteos de las clases son negativamente correlacionados.** Eso ocurre con un total fijo; con un total de Poisson son independientes.

:::figura[Error común: correlación negativa. Separando una corriente de 6 por hora en tres clases con 20 %, 30 % y 50 %, los conteos de las dos primeras clases no muestran correlación.]{componente="PointProcessTimeline"}
```yaml
modo: superposicion
operacion: separar
tasa: 6
probabilidades: [0.2, 0.3, 0.5]
horizonte: 3
corridas: 400
```
:::

## Conexiones

Se demuestra con los [[tiempos-entre-llegadas-exponenciales]] del [[proceso-de-poisson]] y con la ley de la [[distribucion-de-poisson]]: la suma de variables de Poisson independientes es de Poisson. El adelgazamiento con un número fijo de llegadas da la [[distribucion-multinomial]], y las clases resultan independientes gracias a la mezcla de Poisson con [[distribucion-binomial]].

## Formulario

:::formula[Superposición]
$$
N_1 + \cdots + N_k \sim \text{PP}(\lambda_1 + \cdots + \lambda_k)
$$

- $N_i$: procesos de Poisson independientes, $i = 1, \dots, k$.
- $k$: número de corrientes.
- $\lambda_i$: tasa de la corriente $i$.
- $\text{PP}(\lambda)$: proceso de Poisson de tasa $\lambda$.
:::

:::formula[Origen de una llegada]
$$
P(\text{la llegada viene de } N_i) = \frac{\lambda_i}{\lambda_1 + \cdots + \lambda_k}
$$

- $N_i$: corriente $i$.
- $\lambda_i$: tasa de la corriente $i$.
- $\lambda_1 + \cdots + \lambda_k$: tasa total.
:::

:::formula[Adelgazamiento]
$$
N_i \sim \text{PP}(\lambda p_i), \qquad N_1, \dots, N_k \text{ independientes}
$$

- $\lambda$: tasa del proceso original.
- $p_i$: probabilidad de que una llegada sea de la clase $i$.
- $N_i$: proceso de la clase $i$.
- $k$: número de clases.
:::

:::formula[Conteos en un intervalo]
$$
N_i(t) \sim \text{Poisson}(\lambda p_i t)
$$

- $N_i(t)$: llegadas de la clase $i$ en $[0, t]$.
- $\lambda$: tasa original; $p_i$: probabilidad de la clase $i$.
- $t$: longitud del intervalo.
:::
